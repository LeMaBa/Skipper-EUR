const express = require('express');
const multer = require('multer');
const { processEInvoice } = require('../services/eInvoiceParser');

const router = express.Router();

// Multer mit Memory-Storage (kein Temp-File auf Disk)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 20 * 1024 * 1024 // 20 MB
  },
  fileFilter: (req, file, cb) => {
    const allowed = ['application/pdf', 'application/xml', 'text/xml'];
    if (allowed.includes(file.mimetype) || file.originalname.endsWith('.xml') || file.originalname.endsWith('.pdf')) {
      cb(null, true);
    } else {
      cb(new Error('Nur PDF- und XML-Dateien sind erlaubt'));
    }
  }
});

// POST /api/einvoice/parse
router.post('/parse', (req, res) => {
  upload.single('file')(req, res, async (err) => {
    if (err) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({
          success: false,
          error: 'Datei ist zu groß (max. 20 MB)'
        });
      }
      return res.status(400).json({
        success: false,
        error: err.message
      });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'Keine Datei hochgeladen'
      });
    }

    try {
      const result = await processEInvoice(req.file.buffer, req.file.originalname);
      res.json(result);
    } catch (error) {
      console.error('E-Invoice parse error:', error);
      res.status(500).json({
        success: false,
        error: 'Fehler beim Verarbeiten der E-Rechnung: ' + error.message
      });
    }
  });
});

module.exports = router;
