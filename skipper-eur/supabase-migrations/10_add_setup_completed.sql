-- Migration: Setup-Status für neue User
-- Datum: 2026-02-03
-- Zweck: Flag um zu tracken ob User den Einrichtungsdialog abgeschlossen hat

-- =====================================================
-- setup_completed Feld zur settings-Tabelle hinzufügen
-- =====================================================

ALTER TABLE settings ADD COLUMN IF NOT EXISTS setup_completed BOOLEAN DEFAULT FALSE;

-- Kommentar
COMMENT ON COLUMN settings.setup_completed IS 'Gibt an ob der User den initialen Setup-Dialog abgeschlossen hat';
