import { useState, useEffect } from 'react'
import { Save, Mail, Server, CheckCircle, AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react'
import { emailService } from '../../services/emailService'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../context/AuthContext'
import logger from '../../utils/logger'

const EmailSettingsForm = () => {
  const { user } = useAuth()
  const [formData, setFormData] = useState({
    smtp_host: '',
    smtp_port: 587,
    smtp_secure: false,
    smtp_user: '',
    smtp_password: '',
    from_name: '',
    from_email: '',
    reply_to: '',
    default_cc: '',
    default_bcc: ''
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [testResult, setTestResult] = useState(null)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState(null)
  const [serviceAvailable, setServiceAvailable] = useState(null)

  useEffect(() => {
    loadSettings()
    checkServiceHealth()
  }, [user])

  const checkServiceHealth = async () => {
    const available = await emailService.isAvailable()
    setServiceAvailable(available)
  }

  const loadSettings = async () => {
    if (!user) return

    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('email_settings')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (error && error.code !== 'PGRST116') {
        throw error
      }

      if (data) {
        setFormData({
          smtp_host: data.smtp_host || '',
          smtp_port: data.smtp_port || 587,
          smtp_secure: data.smtp_secure || false,
          smtp_user: data.smtp_user || '',
          smtp_password: '', // Passwort wird nicht geladen
          from_name: data.from_name || '',
          from_email: data.from_email || '',
          reply_to: data.reply_to || '',
          default_cc: data.default_cc || '',
          default_bcc: data.default_bcc || ''
        })
      }
    } catch (err) {
      logger.error('Error loading email settings:', err)
      setError('Fehler beim Laden der E-Mail-Einstellungen')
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
      if (formData.smtp_password) {
        encryptedPassword = await emailService.encryptPassword(formData.smtp_password)
      }

      // Daten für Supabase vorbereiten
      const settingsData = {
        user_id: user.id,
        smtp_host: formData.smtp_host,
        smtp_port: parseInt(formData.smtp_port),
        smtp_secure: formData.smtp_secure,
        smtp_user: formData.smtp_user,
        from_name: formData.from_name || null,
        from_email: formData.from_email,
        reply_to: formData.reply_to || null,
        default_cc: formData.default_cc || null,
        default_bcc: formData.default_bcc || null
      }

      // Nur Passwort aktualisieren wenn neu eingegeben
      if (encryptedPassword) {
        settingsData.smtp_password_encrypted = encryptedPassword
      }

      // Upsert (Insert oder Update)
      const { error: upsertError } = await supabase
        .from('email_settings')
        .upsert(settingsData, {
          onConflict: 'user_id'
        })

      if (upsertError) throw upsertError

      // Passwort-Feld leeren nach Speichern
      setFormData(prev => ({ ...prev, smtp_password: '' }))
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      logger.error('Error saving email settings:', err)
      setError(err.message || 'Fehler beim Speichern')
    } finally {
      setSaving(false)
    }
  }

  const handleTestConnection = async () => {
    try {
      setTesting(true)
      setTestResult(null)

      // Aktuelle Einstellungen aus DB holen falls kein Passwort eingegeben
      let testConfig = {
        smtp_host: formData.smtp_host,
        smtp_port: parseInt(formData.smtp_port),
        smtp_secure: formData.smtp_secure,
        smtp_user: formData.smtp_user,
        smtp_password: formData.smtp_password,
        from_email: formData.from_email
      }

      // Wenn kein Passwort eingegeben, Warnung anzeigen
      if (!formData.smtp_password) {
        setTestResult({
          success: false,
          message: 'Bitte geben Sie das SMTP-Passwort ein, um die Verbindung zu testen.'
        })
        return
      }

      await emailService.verifySmtp(testConfig)
      setTestResult({
        success: true,
        message: 'SMTP-Verbindung erfolgreich!'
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

  if (serviceAvailable === false) {
    return (
      <div className="bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="text-yellow-600 dark:text-yellow-400 flex-shrink-0 mt-0.5" size={20} />
          <div>
            <h4 className="font-medium text-yellow-900 dark:text-yellow-200">E-Mail-Service nicht verfügbar</h4>
            <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
              Der E-Mail-Service ist derzeit nicht erreichbar. Bitte stellen Sie sicher, dass der Service läuft.
            </p>
          </div>
        </div>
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

      {/* SMTP Server Einstellungen */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Server className="text-gray-600 dark:text-gray-400" size={20} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">SMTP-Server</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              SMTP-Host <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.smtp_host}
              onChange={(e) => setFormData({ ...formData, smtp_host: e.target.value })}
              placeholder="smtp.gmail.com"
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
              value={formData.smtp_port}
              onChange={(e) => setFormData({ ...formData, smtp_port: e.target.value })}
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              587 (TLS) oder 465 (SSL)
            </p>
          </div>

          <div className="flex items-center pt-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.smtp_secure}
                onChange={(e) => setFormData({ ...formData, smtp_secure: e.target.checked })}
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
              value={formData.smtp_user}
              onChange={(e) => setFormData({ ...formData, smtp_user: e.target.value })}
              placeholder="user@example.com"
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
                value={formData.smtp_password}
                onChange={(e) => setFormData({ ...formData, smtp_password: e.target.value })}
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
        </div>

        {/* Verbindungstest */}
        <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button
            type="button"
            onClick={handleTestConnection}
            disabled={testing || !formData.smtp_host || !formData.smtp_user}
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

      {/* Absender-Einstellungen */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Mail className="text-gray-600 dark:text-gray-400" size={20} />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Absender</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Absender-E-Mail <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              value={formData.from_email}
              onChange={(e) => setFormData({ ...formData, from_email: e.target.value })}
              placeholder="rechnung@firma.de"
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Absender-Name
            </label>
            <input
              type="text"
              value={formData.from_name}
              onChange={(e) => setFormData({ ...formData, from_name: e.target.value })}
              placeholder="Meine Firma GmbH"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Antwort an (Reply-To)
            </label>
            <input
              type="email"
              value={formData.reply_to}
              onChange={(e) => setFormData({ ...formData, reply_to: e.target.value })}
              placeholder="support@firma.de"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Standard-CC
            </label>
            <input
              type="email"
              value={formData.default_cc}
              onChange={(e) => setFormData({ ...formData, default_cc: e.target.value })}
              placeholder="buchhaltung@firma.de"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Diese Adresse erhält eine Kopie jeder E-Mail
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Standard-BCC
            </label>
            <input
              type="email"
              value={formData.default_bcc}
              onChange={(e) => setFormData({ ...formData, default_bcc: e.target.value })}
              placeholder="archiv@firma.de"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Versteckte Kopie (für Archivierung)
            </p>
          </div>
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
          Einstellungen speichern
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

export default EmailSettingsForm
