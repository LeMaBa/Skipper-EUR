import { useState, useEffect } from 'react'
import { Mail, CheckCircle, XCircle, Clock, Loader2, RefreshCw } from 'lucide-react'
import { emailService } from '../../services/emailService'
import { formatDate } from '../../utils/formatDate'

const statusConfig = {
  pending: {
    label: 'Ausstehend',
    icon: Clock,
    color: 'text-yellow-600 dark:text-yellow-400',
    bgColor: 'bg-yellow-100 dark:bg-yellow-900/30'
  },
  sent: {
    label: 'Gesendet',
    icon: CheckCircle,
    color: 'text-green-600 dark:text-green-400',
    bgColor: 'bg-green-100 dark:bg-green-900/30'
  },
  failed: {
    label: 'Fehlgeschlagen',
    icon: XCircle,
    color: 'text-red-600 dark:text-red-400',
    bgColor: 'bg-red-100 dark:bg-red-900/30'
  }
}

const EmailHistory = ({ invoiceId }) => {
  const [logs, setLogs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (invoiceId) {
      loadLogs()
    }
  }, [invoiceId])

  const loadLogs = async () => {
    try {
      setLoading(true)
      setError(null)

      const available = await emailService.isAvailable()
      if (!available) {
        setError('E-Mail-Service nicht verfügbar')
        return
      }

      const logData = await emailService.getLogsForInvoice(invoiceId)
      setLogs(logData)
    } catch (err) {
      setError(err.message || 'Fehler beim Laden der E-Mail-Historie')
    } finally {
      setLoading(false)
    }
  }

  const formatTime = (dateString) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    return date.toLocaleTimeString('de-DE', {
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
          onClick={loadLogs}
          className="mt-2 text-sm text-primary hover:underline"
        >
          Erneut versuchen
        </button>
      </div>
    )
  }

  if (logs.length === 0) {
    return (
      <div className="text-center py-8">
        <Mail className="mx-auto text-gray-400 dark:text-gray-500 mb-2" size={32} />
        <p className="text-gray-600 dark:text-gray-400">
          Noch keine E-Mails für diese Rechnung versendet
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-gray-900 dark:text-white">
          E-Mail-Verlauf ({logs.length})
        </h4>
        <button
          onClick={loadLogs}
          className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          title="Aktualisieren"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      <div className="space-y-3">
        {logs.map((log) => {
          const config = statusConfig[log.status] || statusConfig.pending
          const StatusIcon = config.icon

          return (
            <div
              key={log.id}
              className="border border-gray-200 dark:border-gray-700 rounded-lg p-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${config.bgColor} ${config.color}`}>
                      <StatusIcon size={12} />
                      {config.label}
                    </span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {formatDate(log.created_at)} {formatTime(log.created_at)}
                    </span>
                  </div>

                  <div className="text-sm">
                    <div className="flex items-center gap-2 text-gray-600 dark:text-gray-400">
                      <span className="font-medium">An:</span>
                      <span className="truncate">{log.to_email}</span>
                    </div>

                    {log.cc_emails && (
                      <div className="flex items-center gap-2 text-gray-500 dark:text-gray-500 text-xs mt-1">
                        <span>CC:</span>
                        <span className="truncate">{log.cc_emails}</span>
                      </div>
                    )}

                    <div className="mt-2 text-gray-900 dark:text-white font-medium truncate">
                      {log.subject}
                    </div>

                    {log.body_preview && (
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400 line-clamp-2">
                        {log.body_preview}
                      </p>
                    )}

                    {log.error_message && (
                      <div className="mt-2 text-xs text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded px-2 py-1">
                        {log.error_message}
                      </div>
                    )}
                  </div>
                </div>

                {log.sent_at && (
                  <div className="text-right text-xs text-gray-500 dark:text-gray-400 flex-shrink-0">
                    <div>Gesendet</div>
                    <div>{formatTime(log.sent_at)}</div>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export default EmailHistory
