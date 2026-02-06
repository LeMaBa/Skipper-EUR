import { useState, useEffect } from 'react'
import { Clock, User, FileText, Edit, Send, CheckCircle, XCircle, AlertTriangle } from 'lucide-react'
import { auditService } from '../../services/auditService'
import { formatDate } from '../../utils/formatDate'
import logger from '../../utils/logger'

const actionIcons = {
  created: FileText,
  updated: Edit,
  status_changed: Edit,
  items_changed: Edit,
  sent: Send,
  paid: CheckCircle,
  cancelled: XCircle,
  delete_attempted: AlertTriangle,
  dunning_sent: AlertTriangle
}

const actionLabels = {
  created: 'Erstellt',
  updated: 'Aktualisiert',
  status_changed: 'Status geändert',
  items_changed: 'Positionen geändert',
  sent: 'Versendet',
  paid: 'Als bezahlt markiert',
  cancelled: 'Storniert',
  delete_attempted: 'Löschversuch',
  dunning_sent: 'Mahnung versendet'
}

const actionColors = {
  created: 'text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/30',
  updated: 'text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/30',
  status_changed: 'text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/30',
  items_changed: 'text-purple-600 dark:text-purple-400 bg-purple-100 dark:bg-purple-900/30',
  sent: 'text-indigo-600 dark:text-indigo-400 bg-indigo-100 dark:bg-indigo-900/30',
  paid: 'text-green-600 dark:text-green-400 bg-green-100 dark:bg-green-900/30',
  cancelled: 'text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/30',
  delete_attempted: 'text-red-600 dark:text-red-400 bg-red-100 dark:bg-red-900/30',
  dunning_sent: 'text-orange-600 dark:text-orange-400 bg-orange-100 dark:bg-orange-900/30'
}

const InvoiceAuditTrail = ({ invoiceId }) => {
  const [auditLog, setAuditLog] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    loadAuditLog()
  }, [invoiceId])

  const loadAuditLog = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await auditService.getInvoiceAuditLog(invoiceId)
      setAuditLog(data)
    } catch (err) {
      logger.error('Error loading audit log:', err)
      setError('Änderungshistorie konnte nicht geladen werden')
    } finally {
      setLoading(false)
    }
  }

  const formatDateTime = (dateString) => {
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
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg">
        <p className="text-red-600 dark:text-red-400">{error}</p>
      </div>
    )
  }

  if (auditLog.length === 0) {
    return (
      <div className="p-8 text-center text-gray-500 dark:text-gray-400">
        <Clock size={48} className="mx-auto mb-3 opacity-50" />
        <p>Noch keine Änderungen protokolliert</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
        Änderungshistorie
      </h3>

      <div className="space-y-3">
        {auditLog.map((entry) => {
          const Icon = actionIcons[entry.action] || Edit
          const colorClass = actionColors[entry.action] || actionColors.updated

          return (
            <div
              key={entry.id}
              className="flex gap-3 p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg"
            >
              {/* Icon */}
              <div className={`flex-shrink-0 p-2 rounded-full ${colorClass}`}>
                <Icon size={20} />
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h4 className="font-medium text-gray-900 dark:text-white">
                    {actionLabels[entry.action] || entry.action}
                  </h4>
                  <span className="text-xs text-gray-500 dark:text-gray-400 whitespace-nowrap">
                    {formatDateTime(entry.created_at)}
                  </span>
                </div>

                {entry.changes_summary && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    {entry.changes_summary}
                  </p>
                )}

                {entry.user_email && (
                  <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                    <User size={12} />
                    <span>{entry.user_email}</span>
                  </div>
                )}

                {/* Old/New Values Details */}
                {(entry.old_values || entry.new_values) && (
                  <details className="mt-2">
                    <summary className="text-xs text-gray-500 dark:text-gray-400 cursor-pointer hover:text-gray-700 dark:hover:text-gray-300">
                      Details anzeigen
                    </summary>
                    <div className="mt-2 p-2 bg-gray-50 dark:bg-gray-900 rounded text-xs space-y-2">
                      {entry.old_values && (
                        <div>
                          <span className="font-medium text-gray-700 dark:text-gray-300">Vorher:</span>
                          <pre className="mt-1 text-gray-600 dark:text-gray-400 overflow-x-auto">
                            {JSON.stringify(entry.old_values, null, 2)}
                          </pre>
                        </div>
                      )}
                      {entry.new_values && (
                        <div>
                          <span className="font-medium text-gray-700 dark:text-gray-300">Nachher:</span>
                          <pre className="mt-1 text-gray-600 dark:text-gray-400 overflow-x-auto">
                            {JSON.stringify(entry.new_values, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  </details>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg">
        <p className="text-xs text-blue-900 dark:text-blue-200">
          <strong>GoBD-konform:</strong> Alle Änderungen werden unveränderbar protokolliert und können nicht gelöscht werden.
        </p>
      </div>
    </div>
  )
}

export default InvoiceAuditTrail
