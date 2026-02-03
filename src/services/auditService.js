import { supabase } from '../lib/supabaseClient'

/**
 * Audit Trail Service für Rechnungs-Änderungsprotokoll
 */
export const auditService = {
  /**
   * Audit-Log für Rechnung abrufen
   * @param {string} invoiceId - Rechnungs-ID
   * @returns {Promise<Array>} Audit-Log-Einträge
   */
  async getInvoiceAuditLog(invoiceId) {
    const { data, error } = await supabase
      .from('invoice_audit_trail')
      .select('*')
      .eq('invoice_id', invoiceId)
      .order('created_at', { ascending: false })

    if (error) throw error
    return data || []
  },

  /**
   * Manuell Audit-Eintrag erstellen
   * (Für Frontend-Operationen, die nicht durch Trigger erfasst werden)
   */
  async logAction(invoiceId, action, oldValues = null, newValues = null, summary = null) {
    const { data, error } = await supabase.rpc('log_invoice_audit', {
      p_invoice_id: invoiceId,
      p_action: action,
      p_old_values: oldValues,
      p_new_values: newValues,
      p_summary: summary
    })

    if (error) throw error
    return data
  },

  /**
   * Rechnung sperren (nach Versendung)
   */
  async lockInvoice(invoiceId) {
    const { error } = await supabase.rpc('lock_invoice', {
      p_invoice_id: invoiceId
    })

    if (error) throw error
  },

  /**
   * Hash für Rechnung berechnen
   */
  async calculateHash(invoiceId) {
    const { data, error } = await supabase.rpc('calculate_invoice_hash', {
      p_invoice_id: invoiceId
    })

    if (error) throw error
    return data
  },

  /**
   * Hash verifizieren
   */
  async verifyHash(invoiceId) {
    const { data, error } = await supabase.rpc('verify_invoice_hash', {
      p_invoice_id: invoiceId
    })

    if (error) throw error
    return data
  },

  /**
   * Prüfen ob Rechnung gesperrt ist
   */
  async isInvoiceLocked(invoiceId) {
    const { data, error } = await supabase
      .from('invoices')
      .select('locked')
      .eq('id', invoiceId)
      .single()

    if (error) throw error
    return data?.locked || false
  }
}
