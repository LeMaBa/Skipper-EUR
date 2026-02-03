import { supabase } from '../lib/supabaseClient'

export const customerService = {
  // Alle Kunden abrufen
  async getAll() {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .order('name', { ascending: true })

    if (error) throw error
    return data || []
  },

  // Einzelnen Kunden abrufen
  async getById(id) {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error
    return data
  },

  // Kunden erstellen
  async create(customerData) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    const { data, error } = await supabase
      .from('customers')
      .insert([{ ...customerData, user_id: user.id }])
      .select()
      .single()

    if (error) throw error
    return data
  },

  // Kunden aktualisieren
  async update(id, customerData) {
    const { data, error } = await supabase
      .from('customers')
      .update(customerData)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  // Kunden löschen
  async delete(id) {
    const { error } = await supabase
      .from('customers')
      .delete()
      .eq('id', id)

    if (error) throw error
  },

  // Kunden suchen
  async search(query) {
    const { data, error } = await supabase
      .from('customers')
      .select('*')
      .or(`name.ilike.%${query}%,company.ilike.%${query}%,email.ilike.%${query}%`)
      .order('name', { ascending: true })

    if (error) throw error
    return data || []
  },

  // Statistiken für einen Kunden
  async getCustomerStats(customerId) {
    // Anzahl Rechnungen
    const { data: invoices, error: invoicesError } = await supabase
      .from('invoices')
      .select('id, total_amount, status')
      .eq('customer_id', customerId)

    if (invoicesError) throw invoicesError

    const totalInvoices = invoices?.length || 0
    const totalRevenue = invoices?.reduce((sum, inv) => sum + parseFloat(inv.total_amount), 0) || 0
    const paidInvoices = invoices?.filter(inv => inv.status === 'paid').length || 0
    const overdueInvoices = invoices?.filter(inv => inv.status === 'overdue').length || 0

    return {
      totalInvoices,
      totalRevenue,
      paidInvoices,
      overdueInvoices
    }
  }
}
