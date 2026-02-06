const { supabase } = require('./supabaseClient');

/**
 * Email Logger - Logs email send attempts to Supabase
 */
class EmailLogger {
  constructor(options = {}) {
    this.supabase = options.supabase || supabase;
  }

  /**
   * Create a pending log entry before sending
   * @param {object} params
   * @returns {Promise<string|null>} - Log entry ID
   */
  async createPendingLog(params) {
    if (!this.supabase) {
      console.warn('Supabase not configured - skipping email log');
      return null;
    }

    const { userId, invoiceId, to, cc, bcc, subject, bodyPreview } = params;

    const { data, error } = await this.supabase
      .from('email_logs')
      .insert({
        user_id: userId,
        invoice_id: invoiceId || null,
        to_email: to,
        cc_emails: cc ? cc.join(', ') : null,
        bcc_emails: bcc ? bcc.join(', ') : null,
        subject,
        body_preview: bodyPreview ? bodyPreview.substring(0, 500) : null,
        status: 'pending'
      })
      .select('id')
      .single();

    if (error) {
      console.error('Failed to create email log:', error);
      return null;
    }

    return data.id;
  }

  /**
   * Update log entry to sent status
   * @param {string} logId
   * @param {string} messageId - SMTP message ID
   */
  async markAsSent(logId, messageId) {
    if (!this.supabase || !logId) return;

    const { error } = await this.supabase
      .from('email_logs')
      .update({
        status: 'sent',
        smtp_message_id: messageId,
        sent_at: new Date().toISOString()
      })
      .eq('id', logId);

    if (error) {
      console.error('Failed to update email log (sent):', error);
    }
  }

  /**
   * Update log entry to failed status
   * @param {string} logId
   * @param {string} errorMessage
   */
  async markAsFailed(logId, errorMessage) {
    if (!this.supabase || !logId) return;

    const { error } = await this.supabase
      .from('email_logs')
      .update({
        status: 'failed',
        error_message: errorMessage
      })
      .eq('id', logId);

    if (error) {
      console.error('Failed to update email log (failed):', error);
    }
  }

  /**
   * Get email logs for an invoice
   * @param {string} invoiceId
   * @returns {Promise<Array>}
   */
  async getLogsForInvoice(invoiceId) {
    if (!this.supabase) return [];

    const { data, error } = await this.supabase
      .from('email_logs')
      .select('*')
      .eq('invoice_id', invoiceId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Failed to fetch email logs:', error);
      return [];
    }

    return data || [];
  }

  /**
   * Get email logs for a user
   * @param {string} userId
   * @param {number} limit
   * @returns {Promise<Array>}
   */
  async getLogsForUser(userId, limit = 50) {
    if (!this.supabase) return [];

    const { data, error } = await this.supabase
      .from('email_logs')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Failed to fetch email logs:', error);
      return [];
    }

    return data || [];
  }
}

// Export singleton instance and class
const defaultLogger = new EmailLogger();

module.exports = {
  EmailLogger,
  emailLogger: defaultLogger
};
