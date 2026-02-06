import { useState, useEffect } from 'react'
import { Save, AlertTriangle, Loader2, CheckCircle, Euro, Calendar } from 'lucide-react'
import { dunningService } from '../../services/dunningService'
import logger from '../../utils/logger'

const levelColors = {
  1: 'border-yellow-300 dark:border-yellow-700',
  2: 'border-orange-300 dark:border-orange-700',
  3: 'border-red-300 dark:border-red-700'
}

const levelBadgeColors = {
  1: 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400',
  2: 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400',
  3: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
}

const DunningSettingsForm = () => {
  const [levels, setLevels] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    loadLevels()
  }, [])

  const loadLevels = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await dunningService.getLevels()
      setLevels(data)
    } catch (err) {
      logger.error('Error loading dunning levels:', err)
      setError('Mahnstufen konnten nicht geladen werden')
    } finally {
      setLoading(false)
    }
  }

  const handleChange = (index, field, value) => {
    setLevels(prev => prev.map((level, i) =>
      i === index ? { ...level, [field]: value } : level
    ))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      setSaving(true)
      setError(null)

      for (const level of levels) {
        await dunningService.updateLevel(level.id, {
          fee_amount: parseFloat(level.fee_amount),
          payment_deadline_days: parseInt(level.payment_deadline_days)
        })
      }

      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } catch (err) {
      logger.error('Error saving dunning levels:', err)
      setError(err.message || 'Fehler beim Speichern')
    } finally {
      setSaving(false)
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

      <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <p className="text-sm text-blue-700 dark:text-blue-300">
          Konfigurieren Sie die Mahngebuehren und Zahlungsfristen fuer jede Mahnstufe.
          Mahngebuehren werden separat von der Rechnung erfasst und nicht auf den Rechnungsbetrag aufgeschlagen (GoBD-konform).
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {levels.map((level, index) => (
          <div
            key={level.id}
            className={`bg-white dark:bg-gray-800 rounded-lg shadow-sm border-2 ${levelColors[level.level]} p-6`}
          >
            <div className="flex items-center gap-2 mb-4">
              <span className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full ${levelBadgeColors[level.level]}`}>
                Stufe {level.level}
              </span>
            </div>

            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">
              {level.label}
            </h3>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
              {level.description}
            </p>

            <div className="space-y-4">
              <div>
                <label className="flex items-center gap-1 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  <Euro size={14} />
                  Mahngebuehr
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={level.fee_amount}
                    onChange={(e) => handleChange(index, 'fee_amount', e.target.value)}
                    className="w-full px-3 py-2 pr-8 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">EUR</span>
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  <Calendar size={14} />
                  Zahlungsfrist
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    max="90"
                    value={level.payment_deadline_days}
                    onChange={(e) => handleChange(index, 'payment_deadline_days', e.target.value)}
                    className="w-full px-3 py-2 pr-12 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">Tage</span>
                </div>
              </div>
            </div>
          </div>
        ))}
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

export default DunningSettingsForm
