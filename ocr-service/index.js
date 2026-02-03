const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;

// Konfiguration
const PADDLEOCR_URL = process.env.PADDLEOCR_URL || 'http://paddleocr:8866';
const OLLAMA_URL = process.env.OLLAMA_URL || 'http://ollama:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3.2';

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));

// Prompt laden
const extractPromptTemplate = fs.readFileSync(
  path.join(__dirname, 'prompts', 'extract-receipt.txt'),
  'utf-8'
);

// Health Check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// OCR mit PaddleOCR durchführen (unterstützt verschiedene API-Formate)
async function performOCR(base64Image) {
  // Versuche verschiedene API-Endpunkte (je nach PaddleOCR-Image)
  const endpoints = [
    { url: '/ocr/predict-by-base64', body: { base64_str: base64Image } },
    { url: '/ocr/base64', body: { base64_str: base64Image } },
    { url: '/predict/ocr_system', body: { images: [base64Image] } }
  ];

  let lastError = null;

  for (const endpoint of endpoints) {
    try {
      const response = await fetch(`${PADDLEOCR_URL}${endpoint.url}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(endpoint.body),
        signal: AbortSignal.timeout(60000)
      });

      if (!response.ok) {
        continue;
      }

      const result = await response.json();
      const extractedText = extractTextFromResult(result);

      if (extractedText) {
        return extractedText;
      }
    } catch (error) {
      lastError = error;
    }
  }

  throw new Error(lastError?.message || 'Alle OCR-Endpunkte fehlgeschlagen');
}

// Text aus verschiedenen OCR-Antwortformaten extrahieren
function extractTextFromResult(result) {
  // Format 0: blazordevlab/paddleocrapi
  // { resultcode: 200, data: [[ [[[coords]], [text, conf]], ... ]] }
  if (result.resultcode === 200 && Array.isArray(result.data)) {
    const texts = [];

    // data[0] enthält die OCR-Ergebnisse
    const ocrResults = result.data[0];
    if (Array.isArray(ocrResults)) {
      for (const item of ocrResults) {
        // item = [[[x1,y1],[x2,y2],[x3,y3],[x4,y4]], [text, confidence]]
        if (Array.isArray(item) && item.length >= 2) {
          const textPart = item[1]; // [text, confidence]
          if (Array.isArray(textPart) && typeof textPart[0] === 'string') {
            texts.push(textPart[0]);
          }
        }
      }
    }

    if (texts.length > 0) {
      return texts.join('\n');
    }
  }

  // Format 1: { results: [[{text: "..."}, ...]] }
  if (result.results && Array.isArray(result.results[0])) {
    const texts = result.results[0].map(item =>
      item.text || item[1]?.[0] || (typeof item === 'string' ? item : '')
    );
    return texts.filter(t => t).join('\n');
  }

  // Format 2: { data: [{text: "..."}, ...] }
  if (result.data && Array.isArray(result.data)) {
    const texts = result.data.map(item => item.text || item.words || '');
    return texts.filter(t => t).join('\n');
  }

  // Format 3: { result: [{text: "..."}, ...] }
  if (result.result && Array.isArray(result.result)) {
    const texts = result.result.map(item => item.text || item[1] || '');
    return texts.filter(t => t).join('\n');
  }

  // Format 4: { text: "..." } oder { ocr_result: "..." }
  if (result.text) return result.text;
  if (result.ocr_result) return result.ocr_result;

  // Format 5: Array direkt
  if (Array.isArray(result)) {
    const texts = result.map(item =>
      typeof item === 'string' ? item : (item.text || item[1]?.[0] || '')
    );
    return texts.filter(t => t).join('\n');
  }

  return '';
}

// Daten mit Ollama LLM extrahieren
async function extractWithLLM(ocrText) {
  const prompt = extractPromptTemplate.replace('{ocr_text}', ocrText);

  const response = await fetch(`${OLLAMA_URL}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      prompt: prompt,
      stream: false,
      options: {
        temperature: 0.1,
        num_predict: 500
      }
    })
  });

  if (!response.ok) {
    throw new Error(`Ollama error: ${response.status}`);
  }

  const result = await response.json();
  const responseText = result.response || '';

  // JSON aus der Antwort extrahieren
  const jsonMatch = responseText.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    return JSON.parse(jsonMatch[0]);
  }

  throw new Error('Konnte keine strukturierten Daten extrahieren');
}

// Hauptendpunkt: Bild analysieren und Daten extrahieren
app.post('/api/ocr/extract', async (req, res) => {
  try {
    const { image } = req.body;

    if (!image) {
      return res.status(400).json({
        success: false,
        error: 'Kein Bild bereitgestellt'
      });
    }

    // Base64-Prefix entfernen falls vorhanden
    const base64Data = image.replace(/^data:image\/\w+;base64,/, '');

    // 1. OCR durchführen
    const ocrText = await performOCR(base64Data);

    if (!ocrText.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Kein Text im Bild erkannt'
      });
    }

    // 2. Daten mit LLM extrahieren
    const extractedData = await extractWithLLM(ocrText);

    res.json({
      success: true,
      data: extractedData,
      rawText: ocrText
    });

  } catch (error) {
    console.error('OCR Fehler:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'OCR-Verarbeitung fehlgeschlagen'
    });
  }
});

// Nur OCR ohne LLM (für Debug-Zwecke)
app.post('/api/ocr/text', async (req, res) => {
  try {
    const { image } = req.body;

    if (!image) {
      return res.status(400).json({
        success: false,
        error: 'Kein Bild bereitgestellt'
      });
    }

    const base64Data = image.replace(/^data:image\/\w+;base64,/, '');
    const ocrText = await performOCR(base64Data);

    res.json({
      success: true,
      text: ocrText
    });

  } catch (error) {
    console.error('OCR Fehler:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'OCR-Verarbeitung fehlgeschlagen'
    });
  }
});

// Service-Status prüfen
app.get('/api/status', async (req, res) => {
  const status = {
    ocrService: 'ok',
    paddleocr: 'unknown',
    ollama: 'unknown'
  };

  // PaddleOCR prüfen (verschiedene Health-Endpunkte versuchen)
  try {
    const healthEndpoints = ['/health', '/docs', '/'];
    for (const endpoint of healthEndpoints) {
      try {
        const ocrResponse = await fetch(`${PADDLEOCR_URL}${endpoint}`, {
          signal: AbortSignal.timeout(5000)
        });
        if (ocrResponse.ok) {
          status.paddleocr = 'ok';
          break;
        }
      } catch {
        continue;
      }
    }
    if (status.paddleocr === 'unknown') {
      status.paddleocr = 'error';
    }
  } catch {
    status.paddleocr = 'unreachable';
  }

  // Ollama prüfen
  try {
    const ollamaResponse = await fetch(`${OLLAMA_URL}/api/tags`, {
      signal: AbortSignal.timeout(5000)
    });
    status.ollama = ollamaResponse.ok ? 'ok' : 'error';
  } catch {
    status.ollama = 'unreachable';
  }

  res.json(status);
});

app.listen(PORT, () => {
  console.log(`OCR Service läuft auf Port ${PORT}`);
  console.log(`PaddleOCR URL: ${PADDLEOCR_URL}`);
  console.log(`Ollama URL: ${OLLAMA_URL}`);
  console.log(`Ollama Model: ${OLLAMA_MODEL}`);
});
