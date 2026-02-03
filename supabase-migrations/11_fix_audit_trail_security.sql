-- Migration: Audit Trail Security Fix
-- Datum: 2026-02-03
-- Zweck: Auth.users Exposure durch View entfernen

-- =====================================================
-- View: Sichere Audit Trail (ohne auth.users JOIN)
-- =====================================================

-- Alte View droppen
DROP VIEW IF EXISTS invoice_audit_trail;

-- Neue sichere View erstellen (ohne auth.users)
CREATE OR REPLACE VIEW invoice_audit_trail AS
SELECT
  ial.id,
  ial.invoice_id,
  i.invoice_number,
  ial.user_id,  -- Nur ID, keine Email oder andere User-Daten
  ial.action,
  ial.old_values,
  ial.new_values,
  ial.changes_summary,
  ial.created_at,
  ial.ip_address
FROM invoice_audit_log ial
JOIN invoices i ON i.id = ial.invoice_id
ORDER BY ial.created_at DESC;

-- Row Level Security auf View aktivieren
ALTER VIEW invoice_audit_trail SET (security_invoker = true);

-- Policy für View (User sieht nur Audit Logs eigener Rechnungen)
-- Note: Views erben RLS von den zugrunde liegenden Tabellen
-- Da invoice_audit_log bereits RLS hat, ist die View automatisch geschützt

-- Kommentar
COMMENT ON VIEW invoice_audit_trail IS 'Sichere Audit Trail View ohne auth.users Daten (nur user_id wird exposed)';
