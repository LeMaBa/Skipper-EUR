-- Migration: Benutzer-Stammdaten erweitern
-- Datum: 2026-02-02
-- Zweck: Vollständige Geschäftsdaten für professionelle Rechnungen

-- =====================================================
-- Neue Spalten zur settings-Tabelle hinzufügen
-- =====================================================

-- Adressdaten (teilweise schon vorhanden, werden überprüft)
ALTER TABLE settings ADD COLUMN IF NOT EXISTS address TEXT;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS postal_code TEXT;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS city TEXT;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS country TEXT DEFAULT 'Deutschland';

-- Kontaktdaten (teilweise schon vorhanden)
ALTER TABLE settings ADD COLUMN IF NOT EXISTS phone TEXT;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS website TEXT;

-- Bankverbindung
ALTER TABLE settings ADD COLUMN IF NOT EXISTS bank_name TEXT;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS iban TEXT;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS bic TEXT;

-- Weitere Geschäftsdaten
ALTER TABLE settings ADD COLUMN IF NOT EXISTS ust_id TEXT; -- Umsatzsteuer-Identifikationsnummer
ALTER TABLE settings ADD COLUMN IF NOT EXISTS handelsregister TEXT; -- z.B. "HRB 12345 Amtsgericht Hamburg"

-- Kommentare für Dokumentation
COMMENT ON COLUMN settings.address IS 'Straße und Hausnummer';
COMMENT ON COLUMN settings.postal_code IS 'Postleitzahl';
COMMENT ON COLUMN settings.city IS 'Stadt';
COMMENT ON COLUMN settings.country IS 'Land (Standard: Deutschland)';
COMMENT ON COLUMN settings.phone IS 'Telefonnummer';
COMMENT ON COLUMN settings.email IS 'E-Mail-Adresse';
COMMENT ON COLUMN settings.website IS 'Webseite (optional)';
COMMENT ON COLUMN settings.bank_name IS 'Name der Bank';
COMMENT ON COLUMN settings.iban IS 'IBAN';
COMMENT ON COLUMN settings.bic IS 'BIC/SWIFT-Code';
COMMENT ON COLUMN settings.ust_id IS 'Umsatzsteuer-Identifikationsnummer (optional)';
COMMENT ON COLUMN settings.handelsregister IS 'Handelsregistereintrag (optional)';
