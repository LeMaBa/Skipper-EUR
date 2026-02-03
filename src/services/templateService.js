import { supabase } from '../lib/supabaseClient'

// Default Style Settings
export const DEFAULT_STYLE_SETTINGS = {
  primaryColor: '#3B82F6',
  secondaryColor: '#6B7280',
  textColor: '#1F2937',
  fontFamily: 'Helvetica, Arial, sans-serif',
  fontSize: '10px',
  logoPosition: 'left',
  logoMaxWidth: '150px',
  logoMaxHeight: '80px',
  headerLayout: 'modern',
  footerLayout: 'columns',
  showBankDetails: true,
  showPageNumbers: true,
  alternateRowBackground: false
}

export const templateService = {
  /**
   * Alle Templates des Users abrufen
   */
  async getAll() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    const { data, error } = await supabase
      .from('invoice_templates')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (error) throw error
    return data || []
  },

  /**
   * Einzelnes Template abrufen
   */
  async getById(id) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    const { data, error } = await supabase
      .from('invoice_templates')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single()

    if (error) throw error
    return data
  },

  /**
   * Default-Template des Users abrufen
   */
  async getDefault() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    const { data, error } = await supabase
      .from('invoice_templates')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_default', true)
      .single()

    // Wenn kein Default existiert, null zurückgeben
    if (error && error.code === 'PGRST116') {
      return null
    }

    if (error) throw error
    return data
  },

  /**
   * Neues Template erstellen
   */
  async create(templateData) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    // Wenn dies das erste Template ist, als Default setzen
    const existing = await this.getAll()
    const isDefault = existing.length === 0

    const { data, error } = await supabase
      .from('invoice_templates')
      .insert([{
        user_id: user.id,
        name: templateData.name || 'Neues Template',
        html_content: templateData.html_content || '',
        style_settings: templateData.style_settings || DEFAULT_STYLE_SETTINGS,
        logo_path: templateData.logo_path || null,
        is_default: isDefault
      }])
      .select()
      .single()

    if (error) throw error
    return data
  },

  /**
   * Template aktualisieren
   */
  async update(id, templateData) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    const updateData = {}
    if (templateData.name !== undefined) updateData.name = templateData.name
    if (templateData.html_content !== undefined) updateData.html_content = templateData.html_content
    if (templateData.style_settings !== undefined) updateData.style_settings = templateData.style_settings
    if (templateData.logo_path !== undefined) updateData.logo_path = templateData.logo_path
    if (templateData.is_default !== undefined) updateData.is_default = templateData.is_default

    const { data, error } = await supabase
      .from('invoice_templates')
      .update(updateData)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  /**
   * Template als Default setzen
   */
  async setAsDefault(id) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    // Zuerst alle anderen Templates auf is_default = false setzen
    await supabase
      .from('invoice_templates')
      .update({ is_default: false })
      .eq('user_id', user.id)

    // Dann das gewählte Template als Default setzen
    const { data, error } = await supabase
      .from('invoice_templates')
      .update({ is_default: true })
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single()

    if (error) throw error
    return data
  },

  /**
   * Template löschen
   */
  async delete(id) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    // Prüfen ob es das Default-Template ist
    const template = await this.getById(id)
    const wasDefault = template?.is_default

    const { error } = await supabase
      .from('invoice_templates')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id)

    if (error) throw error

    // Wenn das gelöschte Template Default war, ein neues Default setzen
    if (wasDefault) {
      const remaining = await this.getAll()
      if (remaining.length > 0) {
        await this.setAsDefault(remaining[0].id)
      }
    }

    return true
  },

  /**
   * Logo hochladen
   */
  async uploadLogo(file) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    const fileExt = file.name.split('.').pop()
    const fileName = `${user.id}/template-logos/${Date.now()}.${fileExt}`

    const { data, error } = await supabase.storage
      .from('receipts')
      .upload(fileName, file, {
        contentType: file.type,
        upsert: true
      })

    if (error) throw error

    // Öffentliche URL generieren
    const { data: urlData } = supabase.storage
      .from('receipts')
      .getPublicUrl(fileName)

    return {
      path: fileName,
      url: urlData.publicUrl
    }
  },

  /**
   * Logo löschen
   */
  async deleteLogo(logoPath) {
    if (!logoPath) return

    const { error } = await supabase.storage
      .from('receipts')
      .remove([logoPath])

    if (error) throw error
    return true
  },

  /**
   * Logo-URL abrufen
   */
  getLogoUrl(logoPath) {
    if (!logoPath) return null

    const { data } = supabase.storage
      .from('receipts')
      .getPublicUrl(logoPath)

    return data.publicUrl
  }
}
