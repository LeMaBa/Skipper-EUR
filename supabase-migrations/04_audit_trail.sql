-- Migration: Audit Trail für Rechnungen
-- Datum: 2026-02-02
-- Zweck: GoBD-konforme Änderungsverfolgung und Unveränderbarkeit

-- =====================================================
-- Tabelle: invoice_audit_log (Änderungsprotokoll)
-- =====================================================
CREATE TABLE IF NOT EXISTS invoice_audit_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  invoice_id UUID REFERENCES invoices(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL CHECK (action IN ('created', 'updated', 'status_changed', 'items_changed', 'sent', 'paid', 'cancelled', 'delete_attempted')),
  old_values JSONB,
  new_values JSONB,
  changes_summary TEXT,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Indizes für Performance
CREATE INDEX idx_audit_log_invoice_id ON invoice_audit_log(invoice_id);
CREATE INDEX idx_audit_log_user_id ON invoice_audit_log(user_id);
CREATE INDEX idx_audit_log_action ON invoice_audit_log(action);
CREATE INDEX idx_audit_log_created_at ON invoice_audit_log(created_at DESC);

-- =====================================================
-- Spalte für Rechnung-Hash hinzufügen
-- =====================================================
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS invoice_hash TEXT;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS hash_algorithm TEXT DEFAULT 'SHA-256';
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS locked BOOLEAN DEFAULT FALSE;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS pdf_path TEXT;
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS pdf_generated_at TIMESTAMPTZ;

COMMENT ON COLUMN invoices.pdf_path IS 'Pfad zum archivierten PDF in Supabase Storage (unveränderlich nach Versendung)';
COMMENT ON COLUMN invoices.pdf_generated_at IS 'Zeitpunkt der PDF-Archivierung';

-- Index für Hash (für Verifikation)
CREATE INDEX IF NOT EXISTS idx_invoices_hash ON invoices(invoice_hash);

COMMENT ON COLUMN invoices.invoice_hash IS 'Kryptographischer Hash der Rechnung für Integrität';
COMMENT ON COLUMN invoices.locked IS 'TRUE wenn Rechnung versendet wurde und nicht mehr änderbar ist';

-- =====================================================
-- Funktion: Audit Log Eintrag erstellen
-- =====================================================
CREATE OR REPLACE FUNCTION log_invoice_audit(
  p_invoice_id UUID,
  p_action TEXT,
  p_old_values JSONB DEFAULT NULL,
  p_new_values JSONB DEFAULT NULL,
  p_summary TEXT DEFAULT NULL
)
RETURNS UUID AS $$
DECLARE
  v_user_id UUID;
  v_log_id UUID;
BEGIN
  -- Aktuellen User holen
  v_user_id := auth.uid();

  -- Log-Eintrag erstellen
  INSERT INTO invoice_audit_log (
    invoice_id,
    user_id,
    action,
    old_values,
    new_values,
    changes_summary,
    created_at
  ) VALUES (
    p_invoice_id,
    v_user_id,
    p_action,
    p_old_values,
    p_new_values,
    p_summary,
    NOW()
  ) RETURNING id INTO v_log_id;

  RETURN v_log_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- Funktion: Hash für Rechnung berechnen
-- =====================================================
CREATE OR REPLACE FUNCTION calculate_invoice_hash(p_invoice_id UUID)
RETURNS TEXT AS $$
DECLARE
  v_invoice RECORD;
  v_items_json TEXT;
  v_hash_input TEXT;
  v_hash TEXT;
BEGIN
  -- Rechnung mit Items laden
  SELECT
    invoice_number,
    invoice_date,
    customer_id,
    subtotal,
    tax_rate,
    tax_amount,
    total_amount,
    created_at
  INTO v_invoice
  FROM invoices
  WHERE id = p_invoice_id;

  -- Items als JSON holen (sortiert für konsistenten Hash)
  SELECT json_agg(
    json_build_object(
      'description', description,
      'quantity', quantity,
      'unit_price', unit_price,
      'total', total
    ) ORDER BY sort_order
  )::TEXT INTO v_items_json
  FROM invoice_items
  WHERE invoice_id = p_invoice_id;

  -- Hash-Input zusammenstellen
  v_hash_input := CONCAT(
    v_invoice.invoice_number, '|',
    v_invoice.invoice_date, '|',
    v_invoice.customer_id, '|',
    v_invoice.subtotal, '|',
    v_invoice.tax_rate, '|',
    v_invoice.tax_amount, '|',
    v_invoice.total_amount, '|',
    COALESCE(v_items_json, '[]'), '|',
    v_invoice.created_at
  );

  -- SHA-256 Hash berechnen
  v_hash := encode(digest(v_hash_input, 'sha256'), 'hex');

  -- Hash in Rechnung speichern
  UPDATE invoices
  SET
    invoice_hash = v_hash,
    hash_algorithm = 'SHA-256'
  WHERE id = p_invoice_id;

  RETURN v_hash;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- Funktion: Rechnung sperren (nach Versendung)
-- =====================================================
CREATE OR REPLACE FUNCTION lock_invoice(p_invoice_id UUID)
RETURNS VOID AS $$
BEGIN
  -- Hash berechnen falls noch nicht vorhanden
  IF NOT EXISTS (
    SELECT 1 FROM invoices
    WHERE id = p_invoice_id
    AND invoice_hash IS NOT NULL
  ) THEN
    PERFORM calculate_invoice_hash(p_invoice_id);
  END IF;

  -- Rechnung sperren
  UPDATE invoices
  SET locked = TRUE
  WHERE id = p_invoice_id;

  -- Audit Log
  PERFORM log_invoice_audit(
    p_invoice_id,
    'sent',
    NULL,
    jsonb_build_object('locked', true),
    'Rechnung wurde versendet und gesperrt'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- Trigger: Status-Änderung protokollieren
-- =====================================================
CREATE OR REPLACE FUNCTION trigger_invoice_status_change()
RETURNS TRIGGER AS $$
BEGIN
  -- Prüfen ob Rechnung gesperrt ist
  IF OLD.locked = TRUE AND NEW.locked = TRUE THEN
    -- Nur Status-Änderungen erlauben, keine anderen Felder
    IF (
      OLD.invoice_number IS DISTINCT FROM NEW.invoice_number OR
      OLD.invoice_date IS DISTINCT FROM NEW.invoice_date OR
      OLD.customer_id IS DISTINCT FROM NEW.customer_id OR
      OLD.subtotal IS DISTINCT FROM NEW.subtotal OR
      OLD.tax_rate IS DISTINCT FROM NEW.tax_rate OR
      OLD.total_amount IS DISTINCT FROM NEW.total_amount
    ) THEN
      RAISE EXCEPTION 'Rechnung ist gesperrt und kann nicht mehr geändert werden';
    END IF;
  END IF;

  -- Status-Änderung loggen
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    PERFORM log_invoice_audit(
      NEW.id,
      'status_changed',
      jsonb_build_object('status', OLD.status),
      jsonb_build_object('status', NEW.status),
      CONCAT('Status geändert von "', OLD.status, '" zu "', NEW.status, '"')
    );

    -- Bei Status "sent" → Rechnung sperren
    IF NEW.status = 'sent' AND OLD.status != 'sent' THEN
      NEW.locked := TRUE;
      PERFORM calculate_invoice_hash(NEW.id);
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger an Invoices-Tabelle
DROP TRIGGER IF EXISTS invoice_status_change_trigger ON invoices;
CREATE TRIGGER invoice_status_change_trigger
  BEFORE UPDATE ON invoices
  FOR EACH ROW
  EXECUTE FUNCTION trigger_invoice_status_change();

-- =====================================================
-- Trigger: Invoice Creation loggen
-- =====================================================
CREATE OR REPLACE FUNCTION trigger_invoice_created()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM log_invoice_audit(
    NEW.id,
    'created',
    NULL,
    row_to_json(NEW)::jsonb,
    CONCAT('Rechnung ', NEW.invoice_number, ' erstellt')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS invoice_created_trigger ON invoices;
CREATE TRIGGER invoice_created_trigger
  AFTER INSERT ON invoices
  FOR EACH ROW
  EXECUTE FUNCTION trigger_invoice_created();

-- =====================================================
-- Trigger: Items-Änderungen protokollieren
-- =====================================================
CREATE OR REPLACE FUNCTION trigger_invoice_items_changed()
RETURNS TRIGGER AS $$
DECLARE
  v_locked BOOLEAN;
  v_invoice_exists BOOLEAN;
BEGIN
  -- Prüfen ob Rechnung noch existiert (wichtig für DELETE CASCADE)
  SELECT EXISTS(
    SELECT 1 FROM invoices WHERE id = COALESCE(NEW.invoice_id, OLD.invoice_id)
  ) INTO v_invoice_exists;

  -- Wenn Rechnung nicht mehr existiert, abbrechen (CASCADE Delete läuft)
  IF NOT v_invoice_exists THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  -- Prüfen ob Rechnung gesperrt ist
  SELECT locked INTO v_locked
  FROM invoices
  WHERE id = COALESCE(NEW.invoice_id, OLD.invoice_id);

  IF v_locked = TRUE THEN
    RAISE EXCEPTION 'Rechnung ist gesperrt - Positionen können nicht mehr geändert werden';
  END IF;

  -- Items-Änderung loggen (nur wenn Rechnung noch existiert)
  IF TG_OP = 'INSERT' THEN
    PERFORM log_invoice_audit(
      NEW.invoice_id,
      'items_changed',
      NULL,
      row_to_json(NEW)::jsonb,
      'Position hinzugefügt'
    );
  ELSIF TG_OP = 'UPDATE' THEN
    PERFORM log_invoice_audit(
      NEW.invoice_id,
      'items_changed',
      row_to_json(OLD)::jsonb,
      row_to_json(NEW)::jsonb,
      'Position geändert'
    );
  ELSIF TG_OP = 'DELETE' THEN
    PERFORM log_invoice_audit(
      OLD.invoice_id,
      'items_changed',
      row_to_json(OLD)::jsonb,
      NULL,
      'Position gelöscht'
    );
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS invoice_items_changed_trigger ON invoice_items;
CREATE TRIGGER invoice_items_changed_trigger
  AFTER INSERT OR UPDATE OR DELETE ON invoice_items
  FOR EACH ROW
  EXECUTE FUNCTION trigger_invoice_items_changed();

-- =====================================================
-- Trigger: Rechnung-Löschung protokollieren
-- =====================================================
CREATE OR REPLACE FUNCTION trigger_invoice_deleted()
RETURNS TRIGGER AS $$
BEGIN
  -- Löschung protokollieren BEVOR die Rechnung gelöscht wird
  PERFORM log_invoice_audit(
    OLD.id,
    'delete_attempted',
    row_to_json(OLD)::jsonb,
    NULL,
    CONCAT('Rechnung ', OLD.invoice_number, ' wurde gelöscht')
  );

  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS invoice_deleted_trigger ON invoices;
CREATE TRIGGER invoice_deleted_trigger
  BEFORE DELETE ON invoices
  FOR EACH ROW
  EXECUTE FUNCTION trigger_invoice_deleted();

-- =====================================================
-- Row Level Security (RLS) für Audit Log
-- =====================================================
ALTER TABLE invoice_audit_log ENABLE ROW LEVEL SECURITY;

-- Users können nur ihre eigenen Audit Logs sehen
CREATE POLICY "Users can view own audit logs"
  ON invoice_audit_log FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM invoices
      WHERE invoices.id = invoice_audit_log.invoice_id
      AND invoices.user_id = auth.uid()
    )
  );

-- Audit Logs können nur vom System erstellt werden (nicht direkt vom User)
-- INSERT wird über SECURITY DEFINER Funktionen gesteuert

-- =====================================================
-- View: Audit Trail mit User-Info
-- =====================================================
CREATE OR REPLACE VIEW invoice_audit_trail AS
SELECT
  ial.id,
  ial.invoice_id,
  i.invoice_number,
  ial.action,
  ial.old_values,
  ial.new_values,
  ial.changes_summary,
  ial.created_at,
  u.email as user_email,
  ial.ip_address
FROM invoice_audit_log ial
JOIN invoices i ON i.id = ial.invoice_id
LEFT JOIN auth.users u ON u.id = ial.user_id
ORDER BY ial.created_at DESC;

-- =====================================================
-- Hilfsfunktion: Hash verifizieren
-- =====================================================
CREATE OR REPLACE FUNCTION verify_invoice_hash(p_invoice_id UUID)
RETURNS BOOLEAN AS $$
DECLARE
  v_stored_hash TEXT;
  v_calculated_hash TEXT;
BEGIN
  -- Gespeicherten Hash holen
  SELECT invoice_hash INTO v_stored_hash
  FROM invoices
  WHERE id = p_invoice_id;

  -- Neuen Hash berechnen
  v_calculated_hash := calculate_invoice_hash(p_invoice_id);

  -- Vergleichen
  RETURN v_stored_hash = v_calculated_hash;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- Kommentare für Dokumentation
-- =====================================================
COMMENT ON TABLE invoice_audit_log IS 'GoBD-konformes Änderungsprotokoll für Rechnungen';
COMMENT ON FUNCTION log_invoice_audit IS 'Erstellt Audit-Log-Einträge (wird von Triggern aufgerufen)';
COMMENT ON FUNCTION calculate_invoice_hash IS 'Berechnet SHA-256 Hash für Rechnungsintegrität';
COMMENT ON FUNCTION lock_invoice IS 'Sperrt Rechnung nach Versendung (unveränderbar)';
COMMENT ON FUNCTION verify_invoice_hash IS 'Prüft ob Rechnung seit Erstellung verändert wurde';
