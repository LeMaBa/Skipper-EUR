import { supabase } from '../lib/supabaseClient'

export const settingsService = {
  // Einstellungen abrufen
  async get() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    const { data, error } = await supabase
      .from('settings')
      .select('*')
      .eq('user_id', user.id)
      .single()

    // Falls keine Settings existieren, Default zurückgeben
    if (error && error.code === 'PGRST116') {
      return {
        year: new Date().getFullYear(),
        name: '',
        tax_number: '',
        small_business_limit: 100000
      }
    }

    if (error) throw error
    return data
  },

  // Einstellungen speichern/updaten
  async save(settingsData) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    // Prüfen ob Settings bereits existieren
    const { data: existing } = await supabase
      .from('settings')
      .select('id')
      .eq('user_id', user.id)
      .single()

    if (existing) {
      // Update
      const { data, error } = await supabase
        .from('settings')
        .update(settingsData)
        .eq('user_id', user.id)
        .select()
        .single()

      if (error) throw error
      return data
    } else {
      // Insert
      const { data, error } = await supabase
        .from('settings')
        .insert([{ ...settingsData, user_id: user.id }])
        .select()
        .single()

      if (error) throw error
      return data
    }
  }
}
