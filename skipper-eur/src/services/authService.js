import { supabase } from '../lib/supabaseClient'

export const authService = {
  // Registrierung
  async signUp(email, password) {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    })
    if (error) throw error
    return data
  },

  // Login
  async signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })
    if (error) throw error
    return data
  },

  // Logout
  async signOut() {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  },

  // Current User
  async getCurrentUser() {
    const { data: { user } } = await supabase.auth.getUser()
    return user
  },

  // Session prüfen
  async getSession() {
    const { data: { session } } = await supabase.auth.getSession()
    return session
  },

  // Auth State Listener
  onAuthStateChange(callback) {
    return supabase.auth.onAuthStateChange(callback)
  }
}
