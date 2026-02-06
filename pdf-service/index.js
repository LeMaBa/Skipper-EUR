const express = require('express');
const cors = require('cors');
const path = require('path');
const pdfRoutes = require('./src/routes/pdf');

const app = express();
const PORT = process.env.PORT || 3002;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Static Dashboard
app.use(express.static(path.join(__dirname, 'src/public')));

// Health Check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// PDF Routes
app.use('/api/pdf', pdfRoutes);

// E-Invoice Routes
const einvoiceRoutes = require('./src/routes/einvoice');
app.use('/api/einvoice', einvoiceRoutes);

// Error Handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    error: err.message || 'Internal server error'
  });
});

app.listen(PORT, () => {
  console.log(`PDF Service läuft auf Port ${PORT}`);
});
