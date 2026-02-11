const express = require('express');
const router = express.Router();
const pdfGenerator = require('../services/pdfGenerator');
const zugferdService = require('../services/zugferdService');
const { supabase } = require('../services/supabaseClient');
const jobTracker = require('../services/jobTracker');

// PDF generieren und als Blob zurückgeben
router.post('/generate', async (req, res) => {
  try {
    const { invoice, settings, template, styleSettings, eInvoiceFormat, documentType } = req.body;

    if (!invoice) {
      return res.status(400).json({
        success: false,
        error: 'Invoice data is required',
      });
    }

    // documentType an invoice-Objekt anhängen für Template-Labels
    if (documentType) {
      invoice.documentType = documentType;
    }

    const format = eInvoiceFormat === 'zugferd' ? 'zugferd' : 'standard';
    const { pdfGeneratedTotal, pdfGenerationDuration } = req.app.locals.metrics;
    const endTimer = pdfGenerationDuration.startTimer({ format });

    let pdfBuffer;
    if (eInvoiceFormat === 'zugferd') {
      pdfBuffer = await pdfGenerator.generateZugferdPdf(invoice, settings, template, styleSettings);
    } else {
      pdfBuffer = await pdfGenerator.generatePdf(invoice, settings, template, styleSettings);
    }

    endTimer();
    pdfGeneratedTotal.inc({ format });

    const isQuote = documentType === 'quote';
    const filePrefix = isQuote ? 'Angebot' : 'Rechnung';
    const docNumber = isQuote
      ? invoice.quote_number || 'unknown'
      : invoice.invoice_number || 'unknown';
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filePrefix}_${docNumber}.pdf"`);
    res.send(pdfBuffer);
  } catch (error) {
    req.log.error({ err: error }, 'PDF generation error');
    res.status(500).json({
      success: false,
      error: error.message || 'PDF generation failed',
    });
  }
});

// HTML-Vorschau generieren
router.post('/preview', async (req, res) => {
  try {
    const { invoice, settings, template, styleSettings, documentType } = req.body;

    if (!invoice) {
      return res.status(400).json({
        success: false,
        error: 'Invoice data is required',
      });
    }

    if (documentType) {
      invoice.documentType = documentType;
    }

    const html = await pdfGenerator.generateHtml(invoice, settings, template, styleSettings);

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (error) {
    req.log.error({ err: error }, 'HTML preview error');
    res.status(500).json({
      success: false,
      error: error.message || 'HTML preview generation failed',
    });
  }
});

// PDF generieren und in Supabase archivieren
router.post('/archive', async (req, res) => {
  const { invoice, settings, template, styleSettings, eInvoiceFormat } = req.body;
  const userId = req.user.id;
  let jobId = null;

  try {
    if (!invoice) {
      return res.status(400).json({
        success: false,
        error: 'Invoice data is required',
      });
    }

    if (!supabase) {
      return res.status(503).json({
        success: false,
        error: 'Supabase not configured on server',
      });
    }

    // Job tracken
    jobId = jobTracker.start(invoice.invoice_number, userId);
    req.log.info({ jobId, invoiceNumber: invoice.invoice_number }, 'Archiving invoice');

    // PDF generieren
    const format = eInvoiceFormat === 'zugferd' ? 'zugferd' : 'standard';
    const { pdfGeneratedTotal, pdfGenerationDuration } = req.app.locals.metrics;
    const endTimer = pdfGenerationDuration.startTimer({ format });

    let pdfBuffer;
    if (eInvoiceFormat === 'zugferd') {
      pdfBuffer = await pdfGenerator.generateZugferdPdf(invoice, settings, template, styleSettings);
      req.log.info({ jobId, size: pdfBuffer.length }, 'ZUGFeRD PDF generated');
    } else {
      pdfBuffer = await pdfGenerator.generatePdf(invoice, settings, template, styleSettings);
      req.log.info({ jobId, size: pdfBuffer.length }, 'PDF generated');
    }

    endTimer();
    pdfGeneratedTotal.inc({ format });

    // Dateiname und Pfad
    const filename = `${(invoice.invoice_number || 'unknown').replace(/\//g, '-')}.pdf`;
    const filePath = `${userId}/invoices/${filename}`;

    // In Supabase Storage hochladen
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('receipts')
      .upload(filePath, pdfBuffer, {
        contentType: 'application/pdf',
        upsert: true,
      });

    if (uploadError) {
      req.log.error({ jobId, err: uploadError }, 'Storage upload failed');
      throw new Error(`Storage upload failed: ${uploadError.message}`);
    }

    req.log.info({ jobId, filePath }, 'Uploaded to storage');

    // PDF-Pfad in Datenbank speichern
    const { error: dbError } = await supabase
      .from('invoices')
      .update({
        pdf_path: filePath,
        pdf_generated_at: new Date().toISOString(),
      })
      .eq('id', invoice.id);

    if (dbError) {
      req.log.error({ jobId, err: dbError }, 'Database update failed');
      throw new Error(`Database update failed: ${dbError.message}`);
    }

    // Job als erfolgreich markieren
    jobTracker.complete(jobId, filePath);
    req.log.info({ jobId, invoiceNumber: invoice.invoice_number }, 'Invoice archived successfully');

    res.json({
      success: true,
      pdfPath: filePath,
      jobId,
    });
  } catch (error) {
    req.log.error({ err: error, jobId }, 'Archive error');

    // Job als fehlgeschlagen markieren
    if (jobId) {
      jobTracker.fail(jobId, error.message);
    }

    res.status(500).json({
      success: false,
      error: error.message || 'PDF archiving failed',
      jobId,
    });
  }
});

// XRechnung XML generieren (reines XML fuer B2G)
router.post('/xrechnung', async (req, res) => {
  try {
    const { invoice, settings } = req.body;

    if (!invoice) {
      return res.status(400).json({
        success: false,
        error: 'Invoice data is required',
      });
    }

    const xml = zugferdService.generateXml(invoice, settings);

    res.setHeader('Content-Type', 'application/xml');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${(invoice.invoice_number || 'unknown').replace(/\//g, '-')}_xrechnung.xml"`
    );
    res.send(xml);
  } catch (error) {
    req.log.error({ err: error }, 'XRechnung generation error');
    res.status(500).json({
      success: false,
      error: error.message || 'XRechnung generation failed',
    });
  }
});

// Jobs API
router.get('/jobs', (req, res) => {
  res.json({
    stats: jobTracker.getStats(),
    jobs: jobTracker.getAll(),
  });
});

module.exports = router;
