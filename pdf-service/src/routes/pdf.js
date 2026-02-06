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
        error: 'Invoice data is required'
      });
    }

    // documentType an invoice-Objekt anhängen für Template-Labels
    if (documentType) {
      invoice.documentType = documentType;
    }

    let pdfBuffer;
    if (eInvoiceFormat === 'zugferd') {
      pdfBuffer = await pdfGenerator.generateZugferdPdf(invoice, settings, template, styleSettings);
    } else {
      pdfBuffer = await pdfGenerator.generatePdf(invoice, settings, template, styleSettings);
    }

    const isQuote = documentType === 'quote';
    const filePrefix = isQuote ? 'Angebot' : 'Rechnung';
    const docNumber = isQuote ? (invoice.quote_number || 'unknown') : (invoice.invoice_number || 'unknown');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filePrefix}_${docNumber}.pdf"`);
    res.send(pdfBuffer);

  } catch (error) {
    console.error('PDF generation error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'PDF generation failed'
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
        error: 'Invoice data is required'
      });
    }

    if (documentType) {
      invoice.documentType = documentType;
    }

    const html = await pdfGenerator.generateHtml(invoice, settings, template, styleSettings);

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);

  } catch (error) {
    console.error('HTML preview error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'HTML preview generation failed'
    });
  }
});

// PDF generieren und in Supabase archivieren
router.post('/archive', async (req, res) => {
  const { invoice, settings, template, styleSettings, userId, eInvoiceFormat } = req.body;
  let jobId = null;

  try {
    if (!invoice) {
      return res.status(400).json({
        success: false,
        error: 'Invoice data is required'
      });
    }

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required'
      });
    }

    if (!supabase) {
      return res.status(503).json({
        success: false,
        error: 'Supabase not configured on server'
      });
    }

    // Job tracken
    jobId = jobTracker.start(invoice.invoice_number, userId);
    console.log(`📄 [${jobId}] Archiving invoice ${invoice.invoice_number}`);

    // PDF generieren
    let pdfBuffer;
    if (eInvoiceFormat === 'zugferd') {
      pdfBuffer = await pdfGenerator.generateZugferdPdf(invoice, settings, template, styleSettings);
      console.log(`✅ [${jobId}] ZUGFeRD PDF generated, size: ${pdfBuffer.length} bytes`);
    } else {
      pdfBuffer = await pdfGenerator.generatePdf(invoice, settings, template, styleSettings);
      console.log(`✅ [${jobId}] PDF generated, size: ${pdfBuffer.length} bytes`);
    }

    // Dateiname und Pfad
    const filename = `${(invoice.invoice_number || 'unknown').replace(/\//g, '-')}.pdf`;
    const filePath = `${userId}/invoices/${filename}`;

    // In Supabase Storage hochladen
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('receipts')
      .upload(filePath, pdfBuffer, {
        contentType: 'application/pdf',
        upsert: true
      });

    if (uploadError) {
      console.error(`❌ [${jobId}] Storage upload failed:`, uploadError);
      throw new Error(`Storage upload failed: ${uploadError.message}`);
    }

    console.log(`✅ [${jobId}] Uploaded to storage: ${filePath}`);

    // PDF-Pfad in Datenbank speichern
    const { error: dbError } = await supabase
      .from('invoices')
      .update({
        pdf_path: filePath,
        pdf_generated_at: new Date().toISOString()
      })
      .eq('id', invoice.id);

    if (dbError) {
      console.error(`❌ [${jobId}] Database update failed:`, dbError);
      throw new Error(`Database update failed: ${dbError.message}`);
    }

    // Job als erfolgreich markieren
    jobTracker.complete(jobId, filePath);
    console.log(`✅ [${jobId}] Invoice ${invoice.invoice_number} archived successfully`);

    res.json({
      success: true,
      pdfPath: filePath,
      jobId
    });

  } catch (error) {
    console.error('Archive error:', error);

    // Job als fehlgeschlagen markieren
    if (jobId) {
      jobTracker.fail(jobId, error.message);
    }

    res.status(500).json({
      success: false,
      error: error.message || 'PDF archiving failed',
      jobId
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
        error: 'Invoice data is required'
      });
    }

    const xml = zugferdService.generateXml(invoice, settings);

    res.setHeader('Content-Type', 'application/xml');
    res.setHeader('Content-Disposition', `attachment; filename="${(invoice.invoice_number || 'unknown').replace(/\//g, '-')}_xrechnung.xml"`);
    res.send(xml);

  } catch (error) {
    console.error('XRechnung generation error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'XRechnung generation failed'
    });
  }
});

// Jobs API
router.get('/jobs', (req, res) => {
  res.json({
    stats: jobTracker.getStats(),
    jobs: jobTracker.getAll()
  });
});

module.exports = router;
