-- Migration: PDF-Archivierungs-Spalten hinzufügen
-- Datum: 2026-02-02
-- Zweck: Spalten für unveränderliche PDF-Archivierung

-- =====================================================
-- Neue Spalten zur invoices-Tabelle hinzufügen
-- =====================================================

ALTER TABLE invoices ADD COLUMN IF NOT EXISTS pdf_path TEXT;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS pdf_generated_at TIMESTAMPTZ;

-- Kommentare für Dokumentation
COMMENT ON COLUMN invoices.pdf_path IS 'Pfad zum archivierten PDF in Supabase Storage (unveränderlich nach Versendung)';
COMMENT ON COLUMN invoices.pdf_generated_at IS 'Zeitpunkt der PDF-Archivierung';

-- Index für schnellere Abfragen
CREATE INDEX IF NOT EXISTS idx_invoices_pdf_path ON invoices(pdf_path) WHERE pdf_path IS NOT NULL;
