-- Migration: Fix für Audit Trail Triggers
-- Datum: 2026-02-02
-- Zweck: Behebung von "tuple to be updated was already modified" Fehler

-- =====================================================
-- WICHTIG: Dieses SQL nur ausführen, wenn 04_audit_trail.sql bereits ausgeführt wurde!
-- =====================================================

-- =====================================================
-- Fix: trigger_invoice_status_change
-- Problem: Hash-Berechnung verursachte nested UPDATE conflict
-- Lösung: Hash direkt im Trigger berechnen und in NEW setzen
-- =====================================================
CREATE OR REPLACE FUNCTION trigger_invoice_status_change()
RETURNS TRIGGER AS $$
DECLARE
  v_items_json TEXT;
  v_hash_input TEXT;
  v_hash TEXT;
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

  -- Bei Status "sent" → Rechnung sperren und Hash berechnen
  IF NEW.status = 'sent' AND OLD.status != 'sent' THEN
    NEW.locked := TRUE;

    -- Hash direkt berechnen (inline, ohne separates UPDATE)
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
    WHERE invoice_id = NEW.id;

    -- Hash-Input zusammenstellen
    v_hash_input := CONCAT(
      NEW.invoice_number, '|',
      NEW.invoice_date, '|',
      NEW.customer_id, '|',
      NEW.subtotal, '|',
      NEW.tax_rate, '|',
      NEW.tax_amount, '|',
      NEW.total_amount, '|',
      COALESCE(v_items_json, '[]'), '|',
      NEW.created_at
    );

    -- SHA-256 Hash berechnen
    v_hash := encode(digest(v_hash_input, 'sha256'), 'hex');

    -- Hash in NEW setzen (wird im gleichen UPDATE gespeichert)
    NEW.invoice_hash := v_hash;
    NEW.hash_algorithm := 'SHA-256';
  END IF;

  -- Status-Änderung loggen (NACH dem Lock/Hash)
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    PERFORM log_invoice_audit(
      NEW.id,
      'status_changed',
      jsonb_build_object('status', OLD.status),
      jsonb_build_object('status', NEW.status),
      CONCAT('Status geändert von "', OLD.status, '" zu "', NEW.status, '"')
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- Fix: lock_invoice
-- Problem: Separate UPDATEs für Hash und Lock
-- Lösung: Alles in einem UPDATE
-- =====================================================
CREATE OR REPLACE FUNCTION lock_invoice(p_invoice_id UUID)
RETURNS VOID AS $$
DECLARE
  v_items_json TEXT;
  v_hash_input TEXT;
  v_hash TEXT;
  v_invoice RECORD;
BEGIN
  -- Rechnung laden
  SELECT
    invoice_number,
    invoice_date,
    customer_id,
    subtotal,
    tax_rate,
    tax_amount,
    total_amount,
    created_at,
    invoice_hash
  INTO v_invoice
  FROM invoices
  WHERE id = p_invoice_id;

  -- Hash berechnen falls noch nicht vorhanden
  IF v_invoice.invoice_hash IS NULL THEN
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

    -- Rechnung sperren UND Hash setzen in einem UPDATE
    UPDATE invoices
    SET
      locked = TRUE,
      invoice_hash = v_hash,
      hash_algorithm = 'SHA-256'
    WHERE id = p_invoice_id;
  ELSE
    -- Nur sperren (Hash existiert bereits)
    UPDATE invoices
    SET locked = TRUE
    WHERE id = p_invoice_id;
  END IF;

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
-- Fertig!
-- =====================================================
-- Nach dem Ausführen sollte das Versenden von Rechnungen funktionieren
