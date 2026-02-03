import { supabase } from '../lib/supabaseClient'

export const storageService = {
  /**
   * Datei hochladen
   * @param {File} file - Die hochzuladende Datei
   * @param {string} type - 'income' oder 'expenses'
   * @param {string} id - ID des Eintrags
   */
  async uploadFile(file, type, id) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) throw new Error('Not authenticated')

    // Dateiname: {id}_{timestamp}.{extension}
    const fileExt = file.name.split('.').pop()
    const timestamp = Date.now()
    const fileName = `${id}_${timestamp}.${fileExt}`
    const filePath = `${user.id}/${type}/${fileName}`

    const { data, error } = await supabase.storage
      .from('receipts')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: false
      })

    if (error) throw error

    return {
      path: data.path,
      fullPath: data.fullPath,
      fileName: file.name
    }
  },

  /**
   * Öffentliche URL generieren (signiert für 1 Stunde)
   */
  async getFileUrl(filePath) {
    if (!filePath) return null

    const { data, error } = await supabase.storage
      .from('receipts')
      .createSignedUrl(filePath, 3600) // 1 Stunde gültig

    if (error) throw error
    return data.signedUrl
  },

  /**
   * Datei löschen
   */
  async deleteFile(filePath) {
    if (!filePath) return

    const { error } = await supabase.storage
      .from('receipts')
      .remove([filePath])

    if (error) throw error
  },

  /**
   * Datei herunterladen
   */
  async downloadFile(filePath, fileName) {
    const url = await this.getFileUrl(filePath)
    if (!url) return

    // Download im Browser triggern
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    a.target = '_blank'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }
}
