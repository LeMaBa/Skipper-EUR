import { supabase } from '../lib/supabaseClient'

export const dunningService = {
  /**
   * Mahnstufen laden (initialisiert Defaults wenn leer)
   */
  async getLevels() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    // Defaults initialisieren falls noetig
    await supabase.rpc('initialize_dunning_levels', { p_user_id: user.id })

    const { data, error } = await supabase
      .from('dunning_levels')
      .select('*')
      .eq('user_id', user.id)
      .order('level', { ascending: true })

    if (error) throw error
    return data || []
  },

  /**
   * Mahnstufe aktualisieren (Gebuehr, Zahlungsfrist)
   */
  async updateLevel(id, updates) {
    const { data, error } = await supabase
      .from('dunning_levels')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  /**
   * Dunning-State einer Rechnung abfragen
   * Gibt zurueck: { current_level, next_level, total_fees, is_fully_dunned }
   */
  async getInvoiceDunningState(invoiceId) {
    const { data, error } = await supabase
      .rpc('get_invoice_dunning_state', { p_invoice_id: invoiceId })

    if (error) throw error
    return data
  },

  /**
   * Mahnhistorie einer Rechnung laden
   */
  async getHistory(invoiceId) {
    const { data, error } = await supabase
      .from('dunning_history')
      .select(`
        *,
        email_log:email_logs(id, status, to_email, sent_at, error_message)
      `)
      .eq('invoice_id', invoiceId)
      .order('dunning_level', { ascending: true })

    if (error) throw error
    return data || []
  },

  /**
   * Mahnung erfassen
   */
  async recordDunning({ invoiceId, level, feeAmount, newDeadline, emailLogId, notes }) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    const { data, error } = await supabase
      .from('dunning_history')
      .insert([{
        user_id: user.id,
        invoice_id: invoiceId,
        dunning_level: level,
        fee_amount: feeAmount,
        new_deadline: newDeadline,
        email_log_id: emailLogId || null,
        notes: notes || null
      }])
      .select()
      .single()

    if (error) throw error
    return data
  },

  /**
   * Uebersicht ueberfaelliger Rechnungen mit Mahnstatus fuer Dashboard
   */
  async getOverdueSummary() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    // Alle ueberfaelligen Rechnungen mit deren Mahnhistorie zaehlen
    const { data: overdueInvoices, error: invoiceError } = await supabase
      .from('invoices')
      .select('id')
      .eq('status', 'overdue')

    if (invoiceError) throw invoiceError

    // Mahnungen zaehlen
    const { data: dunningEntries, error: dunningError } = await supabase
      .from('dunning_history')
      .select('invoice_id, dunning_level')
      .eq('user_id', user.id)

    if (dunningError) throw dunningError

    const overdueCount = overdueInvoices?.length || 0
    const dunnedInvoiceIds = new Set(dunningEntries?.map(d => d.invoice_id) || [])
    const dunnedCount = overdueInvoices?.filter(inv => dunnedInvoiceIds.has(inv.id)).length || 0

    return {
      overdueCount,
      dunnedCount,
      undunnedCount: overdueCount - dunnedCount
    }
  }
}
