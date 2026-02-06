import { useState, useEffect } from 'react'
import { useApp } from '../../context/AppContext'
import { Save, CheckCircle, XCircle, Info } from 'lucide-react'
import logger from '../../utils/logger'

const EInvoiceSettingsForm = () => {
  const { settings, updateSettings } = useApp()
  const [formData, setFormData] = useState({
    e_invoice_enabled: false,
    e_invoice_default_profile: 'BASIC'
  })
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (settings) {
      setFormData({
        e_invoice_enabled: settings.e_invoice_enabled || false,
        e_invoice_default_profile: settings.e_invoice_default_profile || 'BASIC'
      })
    }
  }, [settings])

  const handleSubmit = async (e) => {
    e.preventDefault()
    try {
      await updateSettings(formData)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (error) {
      logger.error('Error saving e-invoice settings:', error)
      alert('Fehler beim Speichern: ' + error.message)
    }
  }

  // Pflichtfeld-Check
  const checks = [
    { label: 'Firmenname', ok: !!settings?.name?.trim() },
    { label: 'Adresse', ok: !!settings?.address?.trim() },
    { label: 'PLZ', ok: !!settings?.postal_code?.trim() },
    { label: 'Stadt', ok: !!settings?.city?.trim() },
    { label: 'USt-IdNr. oder Steuernummer', ok: !!settings?.ust_id?.trim() || !!settings?.tax_number?.trim() },
    { label: 'IBAN', ok: !!settings?.iban?.trim() }
  ]

  const allChecksPassed = checks.every(c => c.ok)

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Info-Box */}
      <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <div className="flex gap-3">
          <Info size={20} className="text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-blue-700 dark:text-blue-400 space-y-2">
            <p className="font-medium">E-Rechnung (ZUGFeRD / XRechnung)</p>
            <p>
              Ab dem 01.01.2025 muessen alle B2B-Unternehmen in Deutschland E-Rechnungen empfangen koennen.
              Ab 01.01.2027 gilt die Sendepflicht fuer Unternehmen mit mehr als 800.000 EUR Umsatz,
              ab 01.01.2028 fuer alle Unternehmen.
            </p>
            <p>
              <strong>ZUGFeRD</strong> (Factur-X) erzeugt ein normales PDF mit eingebetteten maschinenlesbaren XML-Daten.
              Empfaenger ohne E-Rechnungs-Software sehen weiterhin ein normales PDF.
            </p>
          </div>
        </div>
      </div>

      {/* Globaler Toggle */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6 space-y-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Konfiguration</h3>

        <div className="flex items-center justify-between">
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
              E-Rechnung standardmaessig aktivieren
            </label>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Neue Rechnungen werden automatisch als ZUGFeRD erstellt
            </p>
          </div>
          <button
            type="button"
            onClick={() => setFormData({ ...formData, e_invoice_enabled: !formData.e_invoice_enabled })}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              formData.e_invoice_enabled ? 'bg-primary' : 'bg-gray-300 dark:bg-gray-600'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                formData.e_invoice_enabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Profil
          </label>
          <select
            value={formData.e_invoice_default_profile}
            onChange={(e) => setFormData({ ...formData, e_invoice_default_profile: e.target.value })}
            className="w-full max-w-xs px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          >
            <option value="BASIC">BASIC (empfohlen)</option>
          </select>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            BASIC-Profil erfuellt alle gesetzlichen Mindestanforderungen nach EN 16931
          </p>
        </div>
      </div>

      {/* Pflichtfeld-Check */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Pflichtfeld-Pruefung
        </h3>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          Diese Felder muessen in den allgemeinen Einstellungen ausgefuellt sein, damit E-Rechnungen erzeugt werden koennen:
        </p>

        <div className="space-y-2">
          {checks.map((check, i) => (
            <div key={i} className="flex items-center gap-2">
              {check.ok ? (
                <CheckCircle size={16} className="text-green-500" />
              ) : (
                <XCircle size={16} className="text-red-500" />
              )}
              <span className={`text-sm ${check.ok ? 'text-gray-700 dark:text-gray-300' : 'text-red-600 dark:text-red-400 font-medium'}`}>
                {check.label}
              </span>
            </div>
          ))}
        </div>

        {allChecksPassed ? (
          <div className="mt-4 p-3 bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg">
            <p className="text-sm text-green-700 dark:text-green-400">
              Alle Pflichtfelder sind ausgefuellt. E-Rechnungen koennen erzeugt werden.
            </p>
          </div>
        ) : (
          <div className="mt-4 p-3 bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <p className="text-sm text-yellow-700 dark:text-yellow-400">
              Bitte fuellen Sie die fehlenden Felder unter &quot;Allgemein&quot; aus, bevor Sie E-Rechnungen aktivieren.
            </p>
          </div>
        )}
      </div>

      {/* Speichern */}
      <div className="flex items-center gap-3">
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors"
        >
          <Save size={18} />
          Speichern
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

export default EInvoiceSettingsForm
