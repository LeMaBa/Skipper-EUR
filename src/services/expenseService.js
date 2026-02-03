import { supabase } from '../lib/supabaseClient'

export const expenseService = {
  // Alle Ausgaben abrufen
  async getAll(year = null) {
    let query = supabase
      .from('expenses')
      .select('*')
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

  // Einzelne Ausgabe
  async getById(id) {
    const { data, error } = await supabase
      .from('expenses')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error
    return data
  },

  // Erstellen
  async create(expenseData) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    const { data, error } = await supabase
      .from('expenses')
      .insert([{ ...expenseData, user_id: user.id }])
      .select()
      .single()

    if (error) throw error
    return data
  },

  // Aktualisieren
  async update(id, expenseData) {
    const { data, error } = await supabase
      .from('expenses')
      .update(expenseData)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  // Löschen
  async delete(id) {
    const { error } = await supabase
      .from('expenses')
      .delete()
      .eq('id', id)

    if (error) throw error
  },

  // Summe berechnen
  async getSum(year = null) {
    let query = supabase
      .from('expenses')
      .select('amount')

    if (year) {
      query = query
        .gte('date', `${year}-01-01`)
        .lte('date', `${year}-12-31`)
    }

    const { data, error } = await query

    if (error) throw error

    return data.reduce((sum, item) => sum + parseFloat(item.amount), 0)
  },

  // Nach Kategorie gruppieren
  async getByCategory(year = null) {
    let query = supabase
      .from('expenses')
      .select('category, amount')

    if (year) {
      query = query
        .gte('date', `${year}-01-01`)
        .lte('date', `${year}-12-31`)
    }

    const { data, error } = await query

    if (error) throw error

    // Gruppieren
    const grouped = {}
    data.forEach(expense => {
      if (!grouped[expense.category]) {
        grouped[expense.category] = 0
      }
      grouped[expense.category] += parseFloat(expense.amount)
    })

    return Object.entries(grouped).map(([category, amount]) => ({
      category,
      amount
    }))
  }
}
