-- Migration: Individuelles Anschreiben für Rechnungen
-- Datum: 2026-02-02
-- Zweck: Möglichkeit für personalisierte Anschreiben auf Rechnungen

-- =====================================================
-- Anschreiben-Feld zur invoices-Tabelle hinzufügen
-- =====================================================

ALTER TABLE invoices ADD COLUMN IF NOT EXISTS greeting TEXT;

-- Kommentar
COMMENT ON COLUMN invoices.greeting IS 'Individuelles Anschreiben/Grußformel für die Rechnung (optional)';
