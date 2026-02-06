import { useState, useEffect } from 'react'
import { AlertTriangle, CheckCircle, XCircle, Clock, Loader2, RefreshCw, Mail } from 'lucide-react'
import { dunningService } from '../../services/dunningService'
import { formatDate } from '../../utils/formatDate'
import { formatCurrency } from '../../utils/formatCurrency'
import logger from '../../utils/logger'

const levelConfig = {
  1: {
    label: 'Zahlungserinnerung',
    color: 'text-yellow-600 dark:text-yellow-400',
    bgColor: 'bg-yellow-100 dark:bg-yellow-900/30',
    borderColor: 'border-yellow-300 dark:border-yellow-700'
  },
  2: {
    label: 'Mahnung',
    color: 'text-orange-600 dark:text-orange-400',
    bgColor: 'bg-orange-100 dark:bg-orange-900/30',
    borderColor: 'border-orange-300 dark:border-orange-700'
  },
  3: {
    label: 'Letzte Mahnung',
    color: 'text-red-600 dark:text-red-400',
    bgColor: 'bg-red-100 dark:bg-red-900/30',
    borderColor: 'border-red-300 dark:border-red-700'
  }
}

const emailStatusConfig = {
  sent: { label: 'Gesendet', icon: CheckCircle, color: 'text-green-600 dark:text-green-400' },
  failed: { label: 'Fehlgeschlagen', icon: XCircle, color: 'text-red-600 dark:text-red-400' },
  pending: { label: 'Ausstehend', icon: Clock, color: 'text-yellow-600 dark:text-yellow-400' }
}

const DunningHistory = ({ invoiceId }) => {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (invoiceId) {
      loadHistory()
    }
  }, [invoiceId])

  const loadHistory = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await dunningService.getHistory(invoiceId)
      setHistory(data)
    } catch (err) {
      logger.error('Error loading dunning history:', err)
      setError('Mahnhistorie konnte nicht geladen werden')
    } finally {
      setLoading(false)
    }
  }

  const formatDateTime = (dateString) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    return date.toLocaleString('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="animate-spin text-primary" size={24} />
      </div>
    )
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <XCircle className="mx-auto text-red-400 mb-2" size={24} />
        <p className="text-sm text-gray-600 dark:text-gray-400">{error}</p>
        <button
          onClick={loadHistory}
          className="mt-2 text-sm text-primary hover:underline"
        >
          Erneut versuchen
        </button>
      </div>
    )
  }

  if (history.length === 0) {
    return (
      <div className="text-center py-8">
        <AlertTriangle className="mx-auto text-gray-400 dark:text-gray-500 mb-2" size={32} />
        <p className="text-gray-600 dark:text-gray-400">
          Noch keine Mahnungen fuer diese Rechnung
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-gray-900 dark:text-white">
          Mahnhistorie ({history.length})
        </h4>
        <button
          onClick={loadHistory}
          className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          title="Aktualisieren"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      <div className="space-y-3">
        {history.map((entry) => {
          const config = levelConfig[entry.dunning_level] || levelConfig[1]
          const emailLog = entry.email_log
          const emailStatus = emailLog ? emailStatusConfig[emailLog.status] || emailStatusConfig.pending : null

          return (
            <div
              key={entry.id}
              className={`border-l-4 ${config.borderColor} border border-gray-200 dark:border-gray-700 rounded-lg p-4`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full ${config.bgColor} ${config.color}`}>
                      <AlertTriangle size={12} />
                      Stufe {entry.dunning_level}: {config.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-gray-500 dark:text-gray-400">Mahngebuehr:</span>
                      <span className="ml-2 font-medium text-gray-900 dark:text-white">
                        {formatCurrency(entry.fee_amount)}
                      </span>
                    </div>
                    {entry.new_deadline && (
                      <div>
                        <span className="text-gray-500 dark:text-gray-400">Neue Frist:</span>
                        <span className="ml-2 font-medium text-gray-900 dark:text-white">
                          {formatDate(entry.new_deadline)}
                        </span>
                      </div>
                    )}
                  </div>

                  {emailLog && (
                    <div className="mt-2 flex items-center gap-2 text-xs">
                      <Mail size={12} className="text-gray-400" />
                      <span className="text-gray-500 dark:text-gray-400">
                        {emailLog.to_email}
                      </span>
                      {emailStatus && (
                        <span className={`inline-flex items-center gap-1 ${emailStatus.color}`}>
                          <emailStatus.icon size={12} />
                          {emailStatus.label}
                        </span>
                      )}
                      {emailLog.error_message && (
                        <span className="text-red-500 dark:text-red-400 truncate">
                          - {emailLog.error_message}
                        </span>
                      )}
                    </div>
                  )}

                  {entry.notes && (
                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400 italic">
                      {entry.notes}
                    </p>
                  )}
                </div>

                <div className="text-right text-xs text-gray-500 dark:text-gray-400 flex-shrink-0">
                  <div>{formatDateTime(entry.sent_at)}</div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default DunningHistory
