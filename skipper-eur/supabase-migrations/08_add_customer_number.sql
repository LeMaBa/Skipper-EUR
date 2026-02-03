-- Migration: Kundennummer hinzufügen
-- Datum: 2026-02-02
-- Zweck: Eindeutige Kundennummer für jeden Kunden

-- =====================================================
-- Kundennummer zur customers-Tabelle hinzufügen
-- =====================================================

ALTER TABLE customers ADD COLUMN IF NOT EXISTS customer_number TEXT;

-- Index für schnellere Suche
CREATE INDEX IF NOT EXISTS idx_customers_customer_number ON customers(customer_number);

-- Kommentar
COMMENT ON COLUMN customers.customer_number IS 'Eindeutige Kundennummer (z.B. K-2024-001)';

-- =====================================================
-- Funktion: Kundennummer generieren
-- =====================================================

CREATE OR REPLACE FUNCTION generate_customer_number(p_user_id UUID)
RETURNS TEXT AS $$
DECLARE
  v_year INTEGER;
  v_count INTEGER;
  v_number TEXT;
BEGIN
  v_year := EXTRACT(YEAR FROM NOW());

  -- Zähle bestehende Kundennummern für diesen User in diesem Jahr
  SELECT COUNT(*) INTO v_count
  FROM customers
  WHERE user_id = p_user_id
    AND customer_number LIKE 'K-' || v_year || '-%';

  -- Neue Nummer generieren
  v_number := 'K-' || v_year || '-' || LPAD((v_count + 1)::TEXT, 3, '0');

  RETURN v_number;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- Trigger: Kundennummer automatisch setzen
-- =====================================================

CREATE OR REPLACE FUNCTION trigger_set_customer_number()
RETURNS TRIGGER AS $$
BEGIN
  -- Nur setzen wenn noch keine Nummer vorhanden
  IF NEW.customer_number IS NULL OR NEW.customer_number = '' THEN
    NEW.customer_number := generate_customer_number(NEW.user_id);
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_customer_number_trigger ON customers;
CREATE TRIGGER set_customer_number_trigger
  BEFORE INSERT ON customers
  FOR EACH ROW
  EXECUTE FUNCTION trigger_set_customer_number();

-- =====================================================
-- Bestehende Kunden mit Nummern versehen
-- =====================================================

-- Für jeden User, setze Kundennummern für bestehende Kunden
DO $$
DECLARE
  v_user_id UUID;
  v_customer RECORD;
  v_counter INTEGER;
BEGIN
  -- Für jeden User
  FOR v_user_id IN SELECT DISTINCT user_id FROM customers WHERE customer_number IS NULL
  LOOP
    v_counter := 1;

    -- Für jeden Kunden dieses Users (sortiert nach created_at)
    FOR v_customer IN
      SELECT id
      FROM customers
      WHERE user_id = v_user_id
        AND customer_number IS NULL
      ORDER BY created_at
    LOOP
      UPDATE customers
      SET customer_number = 'K-' || EXTRACT(YEAR FROM NOW()) || '-' || LPAD(v_counter::TEXT, 3, '0')
      WHERE id = v_customer.id;

      v_counter := v_counter + 1;
    END LOOP;
  END LOOP;
END $$;
