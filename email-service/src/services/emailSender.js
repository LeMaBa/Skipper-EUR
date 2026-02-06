const { createTransport } = require('./smtpClient');
const { TemplateEngine } = require('./templateEngine');
const { EmailLogger } = require('./emailLogger');

/**
 * Email Sender - Core logic with dependency injection for testability
 */
class EmailSender {
  constructor(dependencies = {}) {
    this.createTransport = dependencies.createTransport || createTransport;
    this.templateEngine = dependencies.templateEngine || new TemplateEngine();
    this.logger = dependencies.logger || new EmailLogger();
  }

  /**
   * Send an email
   * @param {object} options
   * @returns {Promise<{ success: boolean, messageId?: string, error?: string }>}
   */
  async send(options) {
    const {
      smtpConfig,
      userId,
      invoiceId,
      to,
      cc,
      bcc,
      subject,
      body,
      invoice,
      settings,
      attachments = [],
      attachPdf = false,
      pdfBuffer = null,
      dunningData = null
    } = options;

    // Prepare template data
    const templateData = dunningData
      ? this.templateEngine.prepareDunningData(invoice, settings, dunningData)
      : this.templateEngine.prepareData(invoice, settings);

    // Render subject with template variables
    const renderedSubject = this.templateEngine.renderString(subject, templateData);

    // Render body (if it contains template variables)
    let renderedBody = body;
    if (dunningData && !body) {
      // Use dunning template
      renderedBody = this.templateEngine.render('dunning', templateData);
    } else if (body && body.includes('{{')) {
      renderedBody = this.templateEngine.renderString(body, templateData);
    }

    // Create pending log entry
    const logId = await this.logger.createPendingLog({
      userId,
      invoiceId,
      to,
      cc,
      bcc,
      subject: renderedSubject,
      bodyPreview: this.stripHtml(renderedBody)
    });

    try {
      // Create transport
      const transport = this.createTransport(smtpConfig);

      // Build email options
      const mailOptions = {
        from: smtpConfig.from_name
          ? `"${smtpConfig.from_name}" <${smtpConfig.from_email}>`
          : smtpConfig.from_email,
        to,
        subject: renderedSubject,
        html: renderedBody
      };

      // Add CC if provided
      if (cc && cc.length > 0) {
        mailOptions.cc = cc.join(', ');
      }

      // Add BCC - include default_bcc from config
      const allBcc = [...(bcc || [])];
      if (smtpConfig.default_bcc) {
        allBcc.push(smtpConfig.default_bcc);
      }
      if (allBcc.length > 0) {
        mailOptions.bcc = allBcc.join(', ');
      }

      // Add default CC from config
      if (smtpConfig.default_cc && !cc?.includes(smtpConfig.default_cc)) {
        mailOptions.cc = mailOptions.cc
          ? `${mailOptions.cc}, ${smtpConfig.default_cc}`
          : smtpConfig.default_cc;
      }

      // Add reply-to if configured
      if (smtpConfig.reply_to) {
        mailOptions.replyTo = smtpConfig.reply_to;
      }

      // Build attachments array
      const emailAttachments = [...attachments];

      // Add PDF attachment if requested
      if (attachPdf && pdfBuffer) {
        const invoiceNumber = (invoice.invoice_number || 'Rechnung').replace(/\//g, '-');
        emailAttachments.push({
          filename: `Rechnung_${invoiceNumber}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf'
        });
      }

      if (emailAttachments.length > 0) {
        mailOptions.attachments = emailAttachments;
      }

      // Send email
      const result = await transport.sendMail(mailOptions);

      // Close transport
      transport.close();

      // Log success
      await this.logger.markAsSent(logId, result.messageId);

      return {
        success: true,
        messageId: result.messageId
      };
    } catch (error) {
      // Log failure
      await this.logger.markAsFailed(logId, error.message);

      return {
        success: false,
        error: error.message || 'Failed to send email'
      };
    }
  }

  /**
   * Generate email preview (rendered HTML)
   * @param {object} options
   * @returns {object}
   */
  preview(options) {
    const { subject, body, invoice, settings, templateName = 'default', dunningData = null } = options;

    const templateData = dunningData
      ? this.templateEngine.prepareDunningData(invoice, settings, dunningData)
      : this.templateEngine.prepareData(invoice, settings);

    let renderedBody;
    if (dunningData && !body) {
      // Use dunning template
      renderedBody = this.templateEngine.render('dunning', templateData);
    } else if (body) {
      // Use provided body
      renderedBody = body.includes('{{')
        ? this.templateEngine.renderString(body, templateData)
        : body;
    } else {
      // Use template
      renderedBody = this.templateEngine.render(templateName, templateData);
    }

    return {
      subject: this.templateEngine.renderString(subject, templateData),
      body: renderedBody,
      plainText: this.stripHtml(renderedBody)
    };
  }

  /**
   * Strip HTML tags from string
   * @param {string} html
   * @returns {string}
   */
  stripHtml(html) {
    if (!html) return '';
    return html
      .replace(/<[^>]*>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
}

// Export class and default instance
const defaultSender = new EmailSender();

module.exports = {
  EmailSender,
  emailSender: defaultSender
};
