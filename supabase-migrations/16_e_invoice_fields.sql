-- E-Rechnung (ZUGFeRD / XRechnung) - Neue Felder
-- EN 16931 konforme elektronische Rechnungen

-- Kunden: USt-ID fuer B2B E-Rechnungen (BT-48)
ALTER TABLE customers ADD COLUMN IF NOT EXISTS ust_id TEXT;

-- Rechnungen: E-Rechnungs-spezifische Felder
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS buyer_reference TEXT;  -- Bestellnummer (BT-13)
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS leitweg_id TEXT;       -- Leitweg-ID (BT-10, nur B2G)
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS e_invoice_format TEXT; -- 'zugferd' | 'xrechnung' | null

-- Settings: E-Rechnungs-Konfiguration
ALTER TABLE settings ADD COLUMN IF NOT EXISTS e_invoice_enabled BOOLEAN DEFAULT false;
ALTER TABLE settings ADD COLUMN IF NOT EXISTS e_invoice_default_profile TEXT DEFAULT 'BASIC';
