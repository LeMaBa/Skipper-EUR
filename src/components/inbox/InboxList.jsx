import { useState, useEffect } from 'react'
import { RefreshCw, Mail, Paperclip, CheckCircle, XCircle, Clock, FileText, Loader2, ArrowRight, Trash2, Eye, EyeOff, AlertCircle, ChevronDown, ChevronUp } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useApp } from '../../context/AppContext'
import { inboxService } from '../../services/inboxService'
import { formatDate } from '../../utils/formatDate'
import { formatCurrency } from '../../utils/formatCurrency'
import ExpenseForm from '../expenses/ExpenseForm'
import Modal from '../shared/Modal'
import ConfirmDialog from '../shared/ConfirmDialog'
import logger from '../../utils/logger'

const statusConfig = {
  new: { label: 'Neu', color: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400', icon: Clock },
  imported: { label: 'Importiert', color: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400', icon: CheckCircle },
  dismissed: { label: 'Verworfen', color: 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-400', icon: XCircle }
}

const InboxList = () => {
  const { user } = useAuth()
  const { expenses } = useApp()
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [checking, setChecking] = useState(false)
  const [filter, setFilter] = useState('all')
  const [expandedId, setExpandedId] = useState(null)
  const [error, setError] = useState(null)
  const [checkResult, setCheckResult] = useState(null)

  // Expense form state
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [importData, setImportData] = useState(null)
  const [importingMessageId, setImportingMessageId] = useState(null)

  // Delete confirm state
  const [deletingMessage, setDeletingMessage] = useState(null)

  useEffect(() => {
    if (user) loadMessages()
  }, [user, filter])

  const loadMessages = async () => {
    try {
      setLoading(true)
      setError(null)
      const msgs = await inboxService.getMessages(user.id, {
        status: filter === 'all' ? undefined : filter
      })
      setMessages(msgs)
    } catch (err) {
      logger.error('Error loading inbox:', err)
      setError('Fehler beim Laden des Posteingangs')
    } finally {
      setLoading(false)
    }
  }

  const handleCheckNow = async () => {
    try {
      setChecking(true)
      setCheckResult(null)
      setError(null)
      const result = await inboxService.checkNow(user.id)
      setCheckResult(result)
      await loadMessages()
    } catch (err) {
      logger.error('Error checking inbox:', err)
      setError(err.message || 'Fehler beim Abrufen neuer E-Mails')
    } finally {
      setChecking(false)
    }
  }

  const handleImportAsExpense = (message) => {
    const data = message.parsed_expense_data
    if (!data) return

    setImportingMessageId(message.id)
    setImportData(data)
    setIsFormOpen(true)
  }

  const handleExpenseFormSubmit = async () => {
    setIsFormOpen(false)
    setImportData(null)

    // Inbox-Nachricht als importiert markieren
    if (importingMessageId) {
      try {
        await inboxService.updateStatus(importingMessageId, 'imported')
        setMessages(prev => prev.map(m =>
          m.id === importingMessageId ? { ...m, status: 'imported' } : m
        ))
      } catch (err) {
        logger.error('Error updating message status:', err)
      }
      setImportingMessageId(null)
    }
  }

  const handleDismiss = async (message) => {
    try {
      await inboxService.updateStatus(message.id, 'dismissed')
      setMessages(prev => prev.map(m =>
        m.id === message.id ? { ...m, status: 'dismissed' } : m
      ))
    } catch (err) {
      logger.error('Error dismissing message:', err)
    }
  }

  const handleDelete = async () => {
    if (!deletingMessage) return
    try {
      await inboxService.deleteMessage(deletingMessage.id)
      setMessages(prev => prev.filter(m => m.id !== deletingMessage.id))
      setDeletingMessage(null)
    } catch (err) {
      logger.error('Error deleting message:', err)
    }
  }

  const newCount = messages.filter(m => m.status === 'new').length

  const filterButtons = [
    { id: 'all', label: 'Alle' },
    { id: 'new', label: 'Neu', count: newCount },
    { id: 'imported', label: 'Importiert' },
    { id: 'dismissed', label: 'Verworfen' }
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Posteingang</h2>
          {newCount > 0 && (
            <span className="inline-flex items-center justify-center h-6 min-w-6 px-2 bg-blue-500 text-white text-xs font-bold rounded-full">
              {newCount}
            </span>
          )}
        </div>
        <button
          onClick={handleCheckNow}
          disabled={checking}
          className="inline-flex items-center gap-2 p-2 md:px-4 md:py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50"
          title="Jetzt prüfen"
        >
          {checking ? (
            <Loader2 className="animate-spin" size={18} />
          ) : (
            <RefreshCw size={18} />
          )}
          <span className="hidden md:inline">Jetzt prüfen</span>
        </button>
      </div>

      {/* Check result */}
      {checkResult && (
        <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3">
          <p className="text-sm text-green-700 dark:text-green-400">
            {checkResult.fetched > 0
              ? `${checkResult.fetched} neue Nachricht(en) abgerufen`
              : 'Keine neuen Nachrichten'}
          </p>
          {checkResult.errors?.length > 0 && (
            <p className="text-xs text-yellow-600 dark:text-yellow-400 mt-1">
              {checkResult.errors.length} Fehler beim Abruf
            </p>
          )}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg p-4">
          <div className="flex items-start gap-2">
            <AlertCircle className="text-red-500 flex-shrink-0 mt-0.5" size={16} />
            <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
          </div>
        </div>
      )}

      {/* Filter Buttons */}
      <div className="flex gap-2 flex-wrap">
        {filterButtons.map(btn => (
          <button
            key={btn.id}
            onClick={() => setFilter(btn.id)}
            className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
              filter === btn.id
                ? 'bg-primary text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
          >
            {btn.label}
            {btn.count > 0 && (
              <span className={`ml-1.5 inline-flex items-center justify-center h-5 min-w-5 px-1 text-xs font-bold rounded-full ${
                filter === btn.id ? 'bg-white/20 text-white' : 'bg-blue-500 text-white'
              }`}>
                {btn.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="animate-spin text-primary" size={32} />
        </div>
      )}

      {/* Empty state */}
      {!loading && messages.length === 0 && (
        <div className="text-center py-12">
          <Mail className="mx-auto mb-3 text-gray-300 dark:text-gray-600" size={48} />
          <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-1">
            {filter === 'all' ? 'Keine Nachrichten' : `Keine ${filterButtons.find(b => b.id === filter)?.label?.toLowerCase()} Nachrichten`}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {filter === 'all'
              ? 'Konfigurieren Sie IMAP unter Einstellungen → E-Mail, oder klicken Sie "Jetzt prüfen".'
              : 'Kein Eintrag mit diesem Status vorhanden.'}
          </p>
        </div>
      )}

      {/* Message list */}
      {!loading && messages.length > 0 && (
        <div className="space-y-3">
          {messages.map(message => (
            <MessageCard
              key={message.id}
              message={message}
              expanded={expandedId === message.id}
              onToggleExpand={() => setExpandedId(expandedId === message.id ? null : message.id)}
              onImport={() => handleImportAsExpense(message)}
              onDismiss={() => handleDismiss(message)}
              onDelete={() => setDeletingMessage(message)}
            />
          ))}
        </div>
      )}

      {/* Expense Form Modal */}
      {isFormOpen && (
        <Modal isOpen={isFormOpen} onClose={() => { setIsFormOpen(false); setImportData(null); setImportingMessageId(null) }} title="Ausgabe aus Posteingang" size="lg">
          <ExpenseForm
            item={importData}
            onSubmit={handleExpenseFormSubmit}
            onCancel={() => { setIsFormOpen(false); setImportData(null); setImportingMessageId(null) }}
          />
        </Modal>
      )}

      {/* Delete confirm */}
      <ConfirmDialog
        isOpen={!!deletingMessage}
        onClose={() => setDeletingMessage(null)}
        onConfirm={handleDelete}
        title="Nachricht löschen"
        message={`Möchten Sie die Nachricht "${deletingMessage?.subject || '(Kein Betreff)'}" wirklich löschen?`}
        confirmLabel="Löschen"
        confirmVariant="danger"
      />
    </div>
  )
}

const MessageCard = ({ message, expanded, onToggleExpand, onImport, onDismiss, onDelete }) => {
  const status = statusConfig[message.status] || statusConfig.new
  const StatusIcon = status.icon
  const hasParseData = !!message.parsed_expense_data
  const attachments = message.attachments || []

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
      {/* Header */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-medium rounded-full ${status.color}`}>
                <StatusIcon size={12} />
                {status.label}
              </span>
              <span className="text-xs text-gray-400 dark:text-gray-500">
                {formatDate(message.date)}
              </span>
            </div>
            <h4 className="text-sm font-medium text-gray-900 dark:text-white truncate">
              {message.subject || '(Kein Betreff)'}
            </h4>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
              Von: {message.from_name ? `${message.from_name} <${message.from_address}>` : message.from_address}
            </p>
          </div>

          {/* Expand button */}
          <button
            onClick={onToggleExpand}
            className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
          >
            {expanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </button>
        </div>

        {/* Attachments */}
        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-2">
            {attachments.map((att, i) => (
              <span
                key={i}
                className="inline-flex items-center gap-1 px-2 py-0.5 text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded"
              >
                <Paperclip size={10} />
                {att.filename}
                {att.parsed?.success && (
                  <CheckCircle size={10} className="text-green-500" />
                )}
                {att.parsed && !att.parsed.success && (
                  <XCircle size={10} className="text-red-400" />
                )}
              </span>
            ))}
          </div>
        )}

        {/* Parse preview */}
        {hasParseData && message.status === 'new' && (
          <div className="mt-2 p-2 bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded text-xs">
            <span className="text-blue-700 dark:text-blue-400">
              Erkannt: <strong>{message.parsed_expense_data.seller?.name || message.parsed_expense_data.description || '—'}</strong>
              {message.parsed_expense_data.amount != null && (
                <> — <strong>{formatCurrency(message.parsed_expense_data.amount)}</strong></>
              )}
            </span>
          </div>
        )}

        {/* Action buttons */}
        {message.status === 'new' && (
          <div className="flex gap-2 mt-3">
            {hasParseData && (
              <button
                onClick={onImport}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors"
              >
                <ArrowRight size={14} />
                Als Ausgabe übernehmen
              </button>
            )}
            <button
              onClick={onDismiss}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              <EyeOff size={14} />
              Verwerfen
            </button>
          </div>
        )}
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div className="border-t border-gray-200 dark:border-gray-700 p-4 bg-gray-50 dark:bg-gray-900/50">
          {/* Email body */}
          {message.body_text && (
            <div className="mb-4">
              <h5 className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase mb-1">Nachrichtentext</h5>
              <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap break-words max-h-40 overflow-y-auto">
                {message.body_text}
              </p>
            </div>
          )}

          {/* Parse result detail */}
          {hasParseData && (
            <div className="mb-4">
              <h5 className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase mb-2">Erkannte Rechnungsdaten</h5>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-gray-500 dark:text-gray-400 text-xs">Absender</span>
                  <p className="font-medium text-gray-900 dark:text-gray-100">
                    {message.parsed_expense_data.seller?.name || message.parsed_expense_data.description || '—'}
                  </p>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400 text-xs">Rechnungs-Nr.</span>
                  <p className="font-medium text-gray-900 dark:text-gray-100">
                    {message.parsed_expense_data.receipt_no || '—'}
                  </p>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400 text-xs">Datum</span>
                  <p className="font-medium text-gray-900 dark:text-gray-100">
                    {message.parsed_expense_data.date || '—'}
                  </p>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400 text-xs">Bruttobetrag</span>
                  <p className="font-medium text-gray-900 dark:text-gray-100">
                    {message.parsed_expense_data.amount != null ? formatCurrency(message.parsed_expense_data.amount) : '—'}
                  </p>
                </div>
                {message.parsed_expense_data.tax_amount > 0 && (
                  <>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400 text-xs">Netto</span>
                      <p className="text-gray-700 dark:text-gray-300">
                        {formatCurrency(message.parsed_expense_data.net_amount)}
                      </p>
                    </div>
                    <div>
                      <span className="text-gray-500 dark:text-gray-400 text-xs">MwSt</span>
                      <p className="text-gray-700 dark:text-gray-300">
                        {formatCurrency(message.parsed_expense_data.tax_amount)}
                      </p>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Actions in detail */}
          <div className="flex gap-2">
            {message.status !== 'new' && hasParseData && (
              <button
                onClick={onImport}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors"
              >
                <ArrowRight size={14} />
                Erneut importieren
              </button>
            )}
            <button
              onClick={onDelete}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg hover:bg-red-100 dark:hover:bg-red-900/40 transition-colors"
            >
              <Trash2 size={14} />
              Löschen
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default InboxList
