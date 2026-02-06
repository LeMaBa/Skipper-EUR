import { useState, useEffect } from 'react'
import { Save, Server, CheckCircle, AlertCircle, Eye, EyeOff, Loader2, Inbox } from 'lucide-react'
import { emailService } from '../../services/emailService'
import { inboxService } from '../../services/inboxService'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../context/AuthContext'
import logger from '../../utils/logger'

const ImapSettingsForm = () => {
  const { user } = useAuth()
  const [formData, setFormData] = useState({
    imap_host: '',
    imap_port: 993,
    imap_secure: true,
    imap_user: '',
    imap_password: '',
    imap_folder: 'INBOX',
    imap_poll_interval: 300,
    imap_enabled: false
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [testResult, setTestResult] = useState(null)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    loadSettings()
  }, [user])

  const loadSettings = async () => {
    if (!user) return

    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('email_settings')
        .select('imap_host, imap_port, imap_secure, imap_user, imap_folder, imap_poll_interval, imap_enabled, imap_last_poll')
        .eq('user_id', user.id)
        .single()

      if (error && error.code !== 'PGRST116') {
        throw error
      }

      if (data) {
        setFormData({
          imap_host: data.imap_host || '',
          imap_port: data.imap_port || 993,
          imap_secure: data.imap_secure !== false,
          imap_user: data.imap_user || '',
          imap_password: '',
          imap_folder: data.imap_folder || 'INBOX',
          imap_poll_interval: data.imap_poll_interval || 300,
          imap_enabled: data.imap_enabled || false
        })
      }
    } catch (err) {
      logger.error('Error loading IMAP settings:', err)
      setError('Fehler beim Laden der IMAP-Einstellungen')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!user) return

    try {
      setSaving(true)
      setError(null)

      // Passwort verschlüsseln wenn eingegeben
      let encryptedPassword = null
      if (formData.imap_password) {
        encryptedPassword = await emailService.encryptPassword(formData.imap_password)
      }

      const settingsData = {
        user_id: user.id,
        imap_host: formData.imap_host || null,
        imap_port: parseInt(formData.imap_port),
        imap_secure: formData.imap_secure,
        imap_user: formData.imap_user || null,
        imap_folder: formData.imap_folder || 'INBOX',
        imap_poll_interval: parseInt(formData.imap_poll_interval) || 300,
        imap_enabled: formData.imap_enabled
      }

      if (encryptedPassword) {
        settingsData.imap_password_encrypted = encryptedPassword
      }

      const { error: upsertError } = await supabase
        .from('email_settings')
        .upsert(settingsData, { onConflict: 'user_id' })

      if (upsertError) throw upsertError

      // Polling starten/stoppen je nach Einstellung
      try {
        if (formData.imap_enabled && formData.imap_host) {
          await inboxService.startPolling(user.id)
        } else {
          await inboxService.stopPolling(user.id)
        }
      } catch {
        // Polling-Fehler nicht als Gesamt-Fehler behandeln
      }

      setFormData(prev => ({ ...prev, imap_password: '' }))
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      logger.error('Error saving IMAP settings:', err)
      setError(err.message || 'Fehler beim Speichern')
    } finally {
      setSaving(false)
    }
  }

  const handleTestConnection = async () => {
    try {
      setTesting(true)
      setTestResult(null)

      if (!formData.imap_password) {
        setTestResult({
          success: false,
          message: 'Bitte geben Sie das IMAP-Passwort ein, um die Verbindung zu testen.'
        })
        return
      }

      const testConfig = {
        imap_host: formData.imap_host,
        imap_port: parseInt(formData.imap_port),
        imap_secure: formData.imap_secure,
        imap_user: formData.imap_user,
        imap_password: formData.imap_password
      }

      await inboxService.verifyImap(testConfig)
      setTestResult({
        success: true,
        message: 'IMAP-Verbindung erfolgreich!'
      })
    } catch (err) {
      setTestResult({
        success: false,
        message: err.message || 'Verbindungstest fehlgeschlagen'
      })
    } finally {
      setTesting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="animate-spin text-primary" size={24} />
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
        </div>
      )}

      {/* IMAP Server Einstellungen */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Inbox className="text-gray-600 dark:text-gray-400" size={20} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">IMAP-Posteingang</h3>
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
          Konfigurieren Sie ein IMAP-Postfach, um eingehende Rechnungen automatisch zu empfangen und zu verarbeiten.
        </p>

        {/* Aktivieren Toggle */}
        <div className="mb-4 pb-4 border-b border-gray-200 dark:border-gray-700">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.imap_enabled}
              onChange={(e) => setFormData({ ...formData, imap_enabled: e.target.checked })}
              className="rounded border-gray-300 dark:border-gray-600 text-primary focus:ring-primary h-5 w-5"
            />
            <div>
              <span className="text-sm font-medium text-gray-900 dark:text-white">IMAP-Posteingang aktivieren</span>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                E-Mails werden automatisch abgerufen und Rechnungsanhänge verarbeitet
              </p>
            </div>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              IMAP-Host <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.imap_host}
              onChange={(e) => setFormData({ ...formData, imap_host: e.target.value })}
              placeholder="imap.gmail.com"
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Port <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              value={formData.imap_port}
              onChange={(e) => setFormData({ ...formData, imap_port: e.target.value })}
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              993 (SSL/TLS) oder 143 (STARTTLS)
            </p>
          </div>

          <div className="flex items-center pt-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.imap_secure}
                onChange={(e) => setFormData({ ...formData, imap_secure: e.target.checked })}
                className="rounded border-gray-300 dark:border-gray-600 text-primary focus:ring-primary"
              />
              <span className="text-sm text-gray-700 dark:text-gray-300">SSL/TLS verwenden</span>
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Benutzername <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.imap_user}
              onChange={(e) => setFormData({ ...formData, imap_user: e.target.value })}
              placeholder="invoice@firma.de"
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Passwort
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={formData.imap_password}
                onChange={(e) => setFormData({ ...formData, imap_password: e.target.value })}
                placeholder="••••••••"
                className="w-full px-3 py-2 pr-10 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Leer lassen um bestehendes Passwort zu behalten
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Ordner
            </label>
            <input
              type="text"
              value={formData.imap_folder}
              onChange={(e) => setFormData({ ...formData, imap_folder: e.target.value })}
              placeholder="INBOX"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              IMAP-Ordner der überwacht werden soll
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Abfrageintervall (Sekunden)
            </label>
            <input
              type="number"
              value={formData.imap_poll_interval}
              onChange={(e) => setFormData({ ...formData, imap_poll_interval: e.target.value })}
              min="60"
              max="3600"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Wie oft neue E-Mails abgerufen werden (60–3600 Sek.)
            </p>
          </div>
        </div>

        {/* Verbindungstest */}
        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button
            type="button"
            onClick={handleTestConnection}
            disabled={testing || !formData.imap_host || !formData.imap_user}
            className="inline-flex items-center gap-2 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
          >
            {testing ? (
              <Loader2 className="animate-spin" size={16} />
            ) : (
              <Server size={16} />
            )}
            Verbindung testen
          </button>

          {testResult && (
            <div className={`mt-3 flex items-center gap-2 text-sm ${testResult.success ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
              {testResult.success ? <CheckCircle size={16} /> : <AlertCircle size={16} />}
              {testResult.message}
            </div>
          )}
        </div>
      </div>

      {/* Submit Button */}
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50"
        >
          {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
          IMAP-Einstellungen speichern
        </button>

        {saved && (
          <span className="text-sm text-green-600 dark:text-green-400 font-medium flex items-center gap-1">
            <CheckCircle size={16} />
            Erfolgreich gespeichert
          </span>
        )}
      </div>
    </form>
  )
}

export default ImapSettingsForm
