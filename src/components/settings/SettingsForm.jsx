import { useState, useEffect } from 'react'
import { useApp } from '../../context/AppContext'
import { Save, Database, Trash2, Download, Info, CheckCircle } from 'lucide-react'
import { loadSampleData, clearAllData } from '../../utils/sampleData'
import { exportAllData } from '../../services/exportService'
import logger from '../../utils/logger'

const SettingsForm = () => {
  const { settings, updateSettings, income, expenses } = useApp()
  const [formData, setFormData] = useState({
    year: new Date().getFullYear(),
    name: '',
    address: '',
    postal_code: '',
    city: '',
    country: 'Deutschland',
    phone: '',
    email: '',
    website: '',
    tax_number: '',
    ust_id: '',
    handelsregister: '',
    small_business_limit: 100000,
    bank_name: '',
    iban: '',
    bic: ''
  })
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (settings) {
      setFormData({
        year: settings.year || new Date().getFullYear(),
        name: settings.name || '',
        address: settings.address || '',
        postal_code: settings.postal_code || '',
        city: settings.city || '',
        country: settings.country || 'Deutschland',
        phone: settings.phone || '',
        email: settings.email || '',
        website: settings.website || '',
        tax_number: settings.tax_number || '',
        ust_id: settings.ust_id || '',
        handelsregister: settings.handelsregister || '',
        small_business_limit: settings.small_business_limit || 100000,
        bank_name: settings.bank_name || '',
        iban: settings.iban || '',
        bic: settings.bic || ''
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
      logger.error('Error saving settings:', error)
      alert('Fehler beim Speichern: ' + error.message)
    }
  }

  const handleYearChange = async (newYear) => {
    const updatedData = { ...formData, year: parseInt(newYear) }
    setFormData(updatedData)

    // Sofort speichern wenn sich das Jahr ändert
    try {
      await updateSettings(updatedData)
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (error) {
      logger.error('Error updating year:', error)
      alert('Fehler beim Ändern des Jahres: ' + error.message)
    }
  }

  const handleBackup = () => {
    try {
      const result = exportAllData(income, expenses, settings)
      alert(result.message)
    } catch (error) {
      logger.error('Backup error:', error)
      alert('Fehler beim Backup: ' + error.message)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Geschäftsjahr - Prominent an erster Stelle */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Geschäftsjahr</h3>

        <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-4">
          <p className="text-sm text-blue-900 dark:text-blue-200">
            <strong>Wichtig:</strong> Alle Einnahmen, Ausgaben und Rechnungen werden nach dem gewählten Jahr gefiltert.
            Änderungen werden sofort übernommen.
          </p>
        </div>

        <div className="max-w-xs">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Aktuelles Geschäftsjahr
          </label>
          <select
            value={formData.year}
            onChange={(e) => handleYearChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          >
            {Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - 5 + i).map(year => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Wähle das Jahr für deine Buchhaltung
          </p>
        </div>
      </div>

      {/* Geschäftsdaten */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Geschäftsdaten</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Name */}
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Name / Firma <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Max Mustermann"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500"
            />
          </div>

          {/* Adresse */}
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Straße und Hausnummer
            </label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="Hafenstraße 123"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500"
            />
          </div>

          {/* PLZ */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Postleitzahl
            </label>
            <input
              type="text"
              value={formData.postal_code}
              onChange={(e) => setFormData({ ...formData, postal_code: e.target.value })}
              placeholder="20457"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500"
            />
          </div>

          {/* Stadt */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Stadt
            </label>
            <input
              type="text"
              value={formData.city}
              onChange={(e) => setFormData({ ...formData, city: e.target.value })}
              placeholder="Hamburg"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500"
            />
          </div>

          {/* Land */}
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Land
            </label>
            <input
              type="text"
              value={formData.country}
              onChange={(e) => setFormData({ ...formData, country: e.target.value })}
              placeholder="Deutschland"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500"
            />
          </div>
        </div>
      </div>

      {/* Kontaktdaten */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Kontaktdaten</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Telefon */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Telefon
            </label>
            <input
              type="tel"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              placeholder="+49 40 1234567"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500"
            />
          </div>

          {/* E-Mail */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              E-Mail
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="info@beispiel.de"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500"
            />
          </div>

          {/* Webseite */}
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Webseite (optional)
            </label>
            <input
              type="url"
              value={formData.website}
              onChange={(e) => setFormData({ ...formData, website: e.target.value })}
              placeholder="https://www.beispiel.de"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500"
            />
          </div>
        </div>
      </div>

      {/* Steuerliche Daten */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Steuerliche Daten</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Steuernummer */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Steuernummer
            </label>
            <input
              type="text"
              value={formData.tax_number}
              onChange={(e) => setFormData({ ...formData, tax_number: e.target.value })}
              placeholder="12/345/67890"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500"
            />
          </div>

          {/* USt-ID */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Umsatzsteuer-ID (optional)
            </label>
            <input
              type="text"
              value={formData.ust_id}
              onChange={(e) => setFormData({ ...formData, ust_id: e.target.value })}
              placeholder="DE123456789"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500"
            />
          </div>

          {/* Handelsregister */}
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Handelsregister (optional)
            </label>
            <input
              type="text"
              value={formData.handelsregister}
              onChange={(e) => setFormData({ ...formData, handelsregister: e.target.value })}
              placeholder="HRB 12345 Amtsgericht Hamburg"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500"
            />
          </div>

          {/* Kleinunternehmer-Grenze */}
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Kleinunternehmer-Grenze (€)
            </label>
            <input
              type="number"
              value={formData.small_business_limit}
              onChange={(e) => setFormData({ ...formData, small_business_limit: parseFloat(e.target.value) || 0 })}
              min="0"
              step="1000"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Standard: 100.000 € (Stand 2026). Bei Überschreitung wird Umsatzsteuer berechnet.
            </p>
          </div>
        </div>
      </div>

      {/* Bankverbindung */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Bankverbindung</h3>

        <div className="space-y-4">
          {/* Bankname */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Bank
            </label>
            <input
              type="text"
              value={formData.bank_name}
              onChange={(e) => setFormData({ ...formData, bank_name: e.target.value })}
              placeholder="Sparkasse Hamburg"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500"
            />
          </div>

          {/* IBAN */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              IBAN
            </label>
            <input
              type="text"
              value={formData.iban}
              onChange={(e) => setFormData({ ...formData, iban: e.target.value })}
              placeholder="DE89 3704 0044 0532 0130 00"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500"
            />
          </div>

          {/* BIC */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              BIC (optional)
            </label>
            <input
              type="text"
              value={formData.bic}
              onChange={(e) => setFormData({ ...formData, bic: e.target.value })}
              placeholder="COBADEFFXXX"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Für SEPA-Überweisungen innerhalb Europas meist nicht mehr erforderlich
            </p>
          </div>
        </div>
      </div>

      {/* Backup-Sektion */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Datensicherung</h3>

        <div className="space-y-4">
          <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <Info className="text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" size={20} />
              <div className="text-sm">
                <p className="font-medium text-blue-900 dark:text-blue-200 mb-1">
                  Automatische Backups durch Supabase
                </p>
                <p className="text-blue-700 dark:text-blue-300">
                  Ihre Daten werden täglich automatisch von Supabase gesichert.
                  Zusätzlich empfehlen wir regelmäßige manuelle Exports.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 rounded-lg">
            <Download className="text-gray-600 dark:text-gray-400 flex-shrink-0 mt-0.5" size={20} />
            <div className="flex-1">
              <h4 className="font-medium text-gray-900 dark:text-white mb-1">Manuelles Backup</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                Lädt Einnahmen, Ausgaben und Einstellungen als CSV/JSON herunter.
              </p>
              <button
                type="button"
                onClick={handleBackup}
                disabled={income.length === 0 && expenses.length === 0}
                className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Backup erstellen
              </button>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                {income.length + expenses.length} Einträge werden gesichert
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Datenverwaltung */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Datenverwaltung</h3>

        <div className="space-y-3">
          <div className="flex items-start gap-3 p-4 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg">
            <Database className="text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" size={20} />
            <div className="flex-1">
              <h4 className="font-medium text-gray-900 dark:text-white mb-1">Beispieldaten laden</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                Lädt Testdaten (3 Einnahmen, 7 Ausgaben) zum Ausprobieren der App.
              </p>
              <button
                type="button"
                onClick={loadSampleData}
                className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors text-sm"
              >
                Beispieldaten laden
              </button>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg">
            <Trash2 className="text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" size={20} />
            <div className="flex-1">
              <h4 className="font-medium text-gray-900 dark:text-white mb-1">Alle Daten löschen</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                Löscht alle Einnahmen und Ausgaben unwiderruflich.
              </p>
              <button
                type="button"
                onClick={clearAllData}
                className="px-4 py-2 bg-danger text-white rounded-lg hover:bg-red-600 transition-colors text-sm"
              >
                Alle Daten löschen
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Submit Button */}
      <div className="flex items-center gap-3">
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors"
        >
          <Save size={18} />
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

export default SettingsForm
