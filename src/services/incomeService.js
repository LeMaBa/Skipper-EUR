import { supabase } from '../lib/supabaseClient'

export const incomeService = {
  // Alle Einnahmen abrufen (automatisch gefiltert durch RLS)
  async getAll(year = null) {
    let query = supabase
      .from('income')
      .select(`
        *,
        invoice:invoices(id, invoice_number, status)
      `)
      .order('date', { ascending: false })

    if (year) {
      query = query
        .gte('date', `${year}-01-01`)
        .lte('date', `${year}-12-31`)
    }

    const { data, error } = await query

    if (error) throw error
    return data || []
  },

  // Einzelne Einnahme
  async getById(id) {
    const { data, error } = await supabase
      .from('income')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error
    return data
  },

  // Einnahme anhand Rechnungs-ID finden
  async getByInvoiceId(invoiceId) {
    const { data, error } = await supabase
      .from('income')
      .select('*')
      .eq('invoice_id', invoiceId)
      .maybeSingle()

    if (error) throw error
    return data
  },

  // Erstellen
  async create(incomeData) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    const { data, error } = await supabase
      .from('income')
      .insert([{ ...incomeData, user_id: user.id }])
      .select()
      .single()

    if (error) throw error
    return data
  },

  // Aktualisieren
  async update(id, incomeData) {
    const { data, error } = await supabase
      .from('income')
      .update(incomeData)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  // Löschen
  async delete(id) {
    const { error } = await supabase
      .from('income')
      .delete()
      .eq('id', id)

    if (error) throw error
  },

  // Summe berechnen
  async getSum(year = null) {
    let query = supabase
      .from('income')
      .select('amount')

    if (year) {
      query = query
        .gte('date', `${year}-01-01`)
        .lte('date', `${year}-12-31`)
    }

    const { data, error } = await query

    if (error) throw error

    return data.reduce((sum, item) => sum + parseFloat(item.amount), 0)
  }
}
