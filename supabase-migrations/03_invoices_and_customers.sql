-- Migration: Rechnungen und Kundenverwaltung
-- Datum: 2026-02-02

-- =====================================================
-- Tabelle: customers (Kunden)
-- =====================================================
CREATE TABLE IF NOT EXISTS customers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  company TEXT,
  email TEXT,
  phone TEXT,
  address TEXT,
  city TEXT,
  postal_code TEXT,
  country TEXT DEFAULT 'Deutschland',
  tax_number TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indizes für customers
CREATE INDEX idx_customers_user_id ON customers(user_id);
CREATE INDEX idx_customers_name ON customers(name);
CREATE INDEX idx_customers_email ON customers(email);

-- =====================================================
-- Tabelle: invoices (Rechnungen)
-- =====================================================
CREATE TABLE IF NOT EXISTS invoices (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
  invoice_number TEXT NOT NULL,
  invoice_date DATE NOT NULL,
  due_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'paid', 'overdue', 'cancelled')),
  subtotal DECIMAL(10,2) NOT NULL DEFAULT 0,
  tax_rate DECIMAL(5,2) DEFAULT 0,
  tax_amount DECIMAL(10,2) DEFAULT 0,
  total_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  notes TEXT,
  terms TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),

  -- Eindeutige Rechnungsnummer pro User
  UNIQUE(user_id, invoice_number)
);

-- Indizes für invoices
CREATE INDEX idx_invoices_user_id ON invoices(user_id);
CREATE INDEX idx_invoices_customer_id ON invoices(customer_id);
CREATE INDEX idx_invoices_status ON invoices(status);
CREATE INDEX idx_invoices_date ON invoices(invoice_date DESC);
CREATE INDEX idx_invoices_number ON invoices(invoice_number);

-- =====================================================
-- Tabelle: invoice_items (Rechnungspositionen)
-- =====================================================
CREATE TABLE IF NOT EXISTS invoice_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_id UUID REFERENCES invoices(id) ON DELETE CASCADE NOT NULL,
  description TEXT NOT NULL,
  quantity DECIMAL(10,2) NOT NULL DEFAULT 1,
  unit_price DECIMAL(10,2) NOT NULL,
  total DECIMAL(10,2) NOT NULL,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indizes für invoice_items
CREATE INDEX idx_invoice_items_invoice_id ON invoice_items(invoice_id);

-- =====================================================
-- Trigger für updated_at
-- =====================================================
CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON customers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_invoices_updated_at BEFORE UPDATE ON invoices
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- Row Level Security (RLS) Policies
-- =====================================================

-- RLS aktivieren
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;

-- Policies für customers
CREATE POLICY "Users can view own customers"
  ON customers FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own customers"
  ON customers FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own customers"
  ON customers FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own customers"
  ON customers FOR DELETE
  USING (auth.uid() = user_id);

-- Policies für invoices
CREATE POLICY "Users can view own invoices"
  ON invoices FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own invoices"
  ON invoices FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own invoices"
  ON invoices FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own invoices"
  ON invoices FOR DELETE
  USING (auth.uid() = user_id);

-- Policies für invoice_items (über invoice zugreifbar)
CREATE POLICY "Users can view own invoice_items"
  ON invoice_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM invoices
      WHERE invoices.id = invoice_items.invoice_id
      AND invoices.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own invoice_items"
  ON invoice_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM invoices
      WHERE invoices.id = invoice_items.invoice_id
      AND invoices.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own invoice_items"
  ON invoice_items FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM invoices
      WHERE invoices.id = invoice_items.invoice_id
      AND invoices.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own invoice_items"
  ON invoice_items FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM invoices
      WHERE invoices.id = invoice_items.invoice_id
      AND invoices.user_id = auth.uid()
    )
  );

-- =====================================================
-- Funktion: Automatische Rechnungsnummer generieren
-- =====================================================
CREATE OR REPLACE FUNCTION generate_invoice_number(p_user_id UUID, p_year INTEGER)
RETURNS TEXT AS $$
DECLARE
  v_count INTEGER;
  v_number TEXT;
BEGIN
  -- Zähle Rechnungen des Users im angegebenen Jahr
  SELECT COUNT(*) INTO v_count
  FROM invoices
  WHERE user_id = p_user_id
  AND EXTRACT(YEAR FROM invoice_date) = p_year;

  -- Generiere Nummer im Format: JAHR-NNNN (z.B. 2026-0001)
  v_number := p_year || '-' || LPAD((v_count + 1)::TEXT, 4, '0');

  RETURN v_number;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- Funktion: Invoice Total automatisch berechnen
-- =====================================================
CREATE OR REPLACE FUNCTION calculate_invoice_total()
RETURNS TRIGGER AS $$
DECLARE
  v_subtotal DECIMAL(10,2);
BEGIN
  -- Summe aller Items berechnen
  SELECT COALESCE(SUM(total), 0) INTO v_subtotal
  FROM invoice_items
  WHERE invoice_id = NEW.invoice_id;

  -- Invoice updaten
  UPDATE invoices
  SET
    subtotal = v_subtotal,
    tax_amount = v_subtotal * (tax_rate / 100),
    total_amount = v_subtotal + (v_subtotal * (tax_rate / 100))
  WHERE id = NEW.invoice_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger für automatische Total-Berechnung
CREATE TRIGGER update_invoice_total_on_item_change
  AFTER INSERT OR UPDATE OR DELETE ON invoice_items
  FOR EACH ROW
  EXECUTE FUNCTION calculate_invoice_total();

-- =====================================================
-- Verknüpfung: income mit invoices verknüpfen
-- =====================================================
ALTER TABLE income ADD COLUMN IF NOT EXISTS invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS idx_income_invoice_id ON income(invoice_id);

-- =====================================================
-- Beispiel-Daten für Entwicklung (optional)
-- =====================================================
-- HINWEIS: Diese werden nur eingefügt wenn die Tabelle leer ist
-- Kommentiere diesen Abschnitt aus für Production!

/*
INSERT INTO customers (user_id, name, company, email, phone, address, city, postal_code)
SELECT
  auth.uid(),
  'Max Mustermann',
  'Mustermann GmbH',
  'max@mustermann.de',
  '+49 123 456789',
  'Musterstraße 123',
  'Hamburg',
  '20095'
WHERE NOT EXISTS (SELECT 1 FROM customers LIMIT 1);
*/

COMMENT ON TABLE customers IS 'Kundendatenbank für Rechnungsstellung';
COMMENT ON TABLE invoices IS 'Rechnungen mit Status-Tracking';
COMMENT ON TABLE invoice_items IS 'Rechnungspositionen';
COMMENT ON COLUMN invoices.status IS 'draft=Entwurf, sent=Versendet, paid=Bezahlt, overdue=Überfällig, cancelled=Storniert';
