import { useState } from 'react'
import { Search, Edit, Trash2, Eye, Download, CheckCircle, Clock, Send, XCircle, AlertCircle, ArrowRightCircle, Mail } from 'lucide-react'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDate } from '../../utils/formatDate'
import ConfirmDialog from '../shared/ConfirmDialog'
import SendEmailDialog from '../email/SendEmailDialog'

const statusConfig = {
  draft: {
    label: 'Entwurf',
    icon: Clock,
    color: 'text-gray-600 dark:text-gray-400',
    bgColor: 'bg-gray-100 dark:bg-gray-800',
    borderColor: 'border-gray-300 dark:border-gray-600'
  },
  sent: {
    label: 'Versendet',
    icon: Send,
    color: 'text-blue-600 dark:text-blue-400',
    bgColor: 'bg-blue-100 dark:bg-blue-900/30',
    borderColor: 'border-blue-300 dark:border-blue-800'
  },
  accepted: {
    label: 'Angenommen',
    icon: CheckCircle,
    color: 'text-green-600 dark:text-green-400',
    bgColor: 'bg-green-100 dark:bg-green-900/30',
    borderColor: 'border-green-300 dark:border-green-800'
  },
  declined: {
    label: 'Abgelehnt',
    icon: XCircle,
    color: 'text-red-600 dark:text-red-400',
    bgColor: 'bg-red-100 dark:bg-red-900/30',
    borderColor: 'border-red-300 dark:border-red-800'
  },
  expired: {
    label: 'Abgelaufen',
    icon: AlertCircle,
    color: 'text-orange-600 dark:text-orange-400',
    bgColor: 'bg-orange-100 dark:bg-orange-900/30',
    borderColor: 'border-orange-300 dark:border-orange-800'
  },
  converted: {
    label: 'Umgewandelt',
    icon: ArrowRightCircle,
    color: 'text-purple-600 dark:text-purple-400',
    bgColor: 'bg-purple-100 dark:bg-purple-900/30',
    borderColor: 'border-purple-300 dark:border-purple-800'
  }
}

const QuoteList = ({ quotes, onEdit, onDelete, onChangeStatus, onDownloadPDF, onPreviewPDF, onConvertToInvoice }) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false)
  const [quoteToDelete, setQuoteToDelete] = useState(null)
  const [convertDialogOpen, setConvertDialogOpen] = useState(false)
  const [quoteToConvert, setQuoteToConvert] = useState(null)
  const [emailDialogOpen, setEmailDialogOpen] = useState(false)
  const [selectedQuoteForEmail, setSelectedQuoteForEmail] = useState(null)

  const filteredQuotes = quotes.filter(quote => {
    const query = searchQuery.toLowerCase()
    const matchesSearch =
      quote.quote_number?.toLowerCase().includes(query) ||
      quote.customer?.name?.toLowerCase().includes(query) ||
      quote.customer?.company?.toLowerCase().includes(query)

    const matchesStatus = statusFilter === 'all' || quote.status === statusFilter

    return matchesSearch && matchesStatus
  })

  const handleDeleteClick = (quote) => {
    setQuoteToDelete(quote)
    setConfirmDialogOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (quoteToDelete) {
      await onDelete(quoteToDelete.id)
      setQuoteToDelete(null)
    }
  }

  const handleConvertClick = (quote) => {
    setQuoteToConvert(quote)
    setConvertDialogOpen(true)
  }

  const handleConvertConfirm = async () => {
    if (quoteToConvert) {
      await onConvertToInvoice(quoteToConvert.id)
      setQuoteToConvert(null)
    }
  }

  const handleSendEmail = (quote) => {
    // Adaptiere das Quote-Objekt für den Email-Dialog (erwartet invoice-Felder)
    const quoteAsInvoice = {
      ...quote,
      invoice_number: quote.quote_number,
      invoice_date: quote.quote_date,
      due_date: quote.validity_date
    }
    setSelectedQuoteForEmail(quoteAsInvoice)
    setEmailDialogOpen(true)
  }

  if (quotes.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-12 text-center">
        <Eye size={48} className="text-gray-400 dark:text-gray-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Noch keine Angebote
        </h3>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Erstellen Sie Ihr erstes Angebot für einen Kunden
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500" size={20} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Angebote suchen..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
        >
          <option value="all">Alle Status</option>
          <option value="draft">Entwurf</option>
          <option value="sent">Versendet</option>
          <option value="accepted">Angenommen</option>
          <option value="declined">Abgelehnt</option>
          <option value="expired">Abgelaufen</option>
          <option value="converted">Umgewandelt</option>
        </select>
      </div>

      {/* Mobile Card View */}
      <div className="md:hidden space-y-3">
        {filteredQuotes.map((quote) => {
          const config = statusConfig[quote.status] || statusConfig.draft
          const StatusIcon = config.icon
          const isDraft = quote.status === 'draft'

          return (
            <div key={quote.id} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
              <div className="flex items-start justify-between mb-1">
                <span className="font-medium text-gray-900 dark:text-white">{quote.quote_number}</span>
                <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${config.bgColor} ${config.color}`}>
                  <StatusIcon size={12} />
                  {config.label}
                </span>
              </div>
              <p className="text-sm font-medium text-gray-900 dark:text-white">{quote.customer?.name || 'Unbekannt'}</p>
              {quote.customer?.company && (
                <p className="text-xs text-gray-500 dark:text-gray-400">{quote.customer.company}</p>
              )}
              <div className="flex items-center justify-between mt-2 mb-2">
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {formatDate(quote.quote_date)} — gültig bis {formatDate(quote.validity_date)}
                </span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">{formatCurrency(quote.total_amount)}</span>
              </div>
              <div className="flex items-center gap-1 pt-2 border-t border-gray-100 dark:border-gray-700">
                <select
                  value={quote.status}
                  onChange={(e) => onChangeStatus(quote.id, e.target.value)}
                  disabled={quote.status === 'converted'}
                  className={`text-xs font-medium px-2 py-1.5 rounded-lg border ${config.color} border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 cursor-pointer appearance-none disabled:opacity-50 disabled:cursor-not-allowed`}
                >
                  <option value="draft">Entwurf</option>
                  <option value="sent">Versendet</option>
                  <option value="accepted">Angenommen</option>
                  <option value="declined">Abgelehnt</option>
                  <option value="expired">Abgelaufen</option>
                  {quote.status === 'converted' && <option value="converted">Umgewandelt</option>}
                </select>
                <div className="flex-1" />
                {quote.status === 'accepted' && (
                  <button
                    onClick={() => handleConvertClick(quote)}
                    className="p-2 text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 rounded transition-colors"
                    title="In Rechnung umwandeln"
                  >
                    <ArrowRightCircle size={18} />
                  </button>
                )}
                {onPreviewPDF && (
                  <button
                    onClick={() => onPreviewPDF(quote)}
                    className="p-2 text-gray-600 dark:text-gray-400 hover:text-primary dark:hover:text-blue-400 rounded transition-colors"
                    title="PDF Vorschau"
                  >
                    <Eye size={18} />
                  </button>
                )}
                {onDownloadPDF && (
                  <button
                    onClick={() => onDownloadPDF(quote)}
                    className="p-2 text-gray-600 dark:text-gray-400 hover:text-success dark:hover:text-green-400 rounded transition-colors"
                    title="PDF herunterladen"
                  >
                    <Download size={18} />
                  </button>
                )}
                <button
                  onClick={() => handleSendEmail(quote)}
                  className="p-2 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 rounded transition-colors"
                  title="E-Mail senden"
                >
                  <Mail size={18} />
                </button>
                {isDraft && (
                  <>
                    <button
                      onClick={() => onEdit(quote)}
                      className="p-2 text-gray-600 dark:text-gray-400 hover:text-primary dark:hover:text-blue-400 rounded transition-colors"
                      title="Bearbeiten"
                    >
                      <Edit size={18} />
                    </button>
                    <button
                      onClick={() => handleDeleteClick(quote)}
                      className="p-2 text-gray-600 dark:text-gray-400 hover:text-danger dark:hover:text-red-400 rounded transition-colors"
                      title="Löschen"
                    >
                      <Trash2 size={18} />
                    </button>
                  </>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  Nummer
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  Kunde
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  Datum
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  Gültig bis
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  Betrag
                </th>
                <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  Status
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">
                  Aktionen
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
              {filteredQuotes.map((quote) => {
                const config = statusConfig[quote.status] || statusConfig.draft
                const isDraft = quote.status === 'draft'

                return (
                  <tr key={quote.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <td className="px-4 py-3">
                      <span className="font-medium text-gray-900 dark:text-white">
                        {quote.quote_number}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <div className="font-medium text-gray-900 dark:text-white">
                          {quote.customer?.name || 'Unbekannt'}
                        </div>
                        {quote.customer?.company && (
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            {quote.customer.company}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                      {formatDate(quote.quote_date)}
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                      {formatDate(quote.validity_date)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-900 dark:text-white">
                      {formatCurrency(quote.total_amount)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="relative">
                        <select
                          value={quote.status}
                          onChange={(e) => onChangeStatus(quote.id, e.target.value)}
                          disabled={quote.status === 'converted'}
                          className={`text-xs font-medium px-3 py-1.5 pr-8 rounded-lg border ${config.color} border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 focus:ring-2 focus:ring-primary focus:border-transparent cursor-pointer appearance-none disabled:opacity-50 disabled:cursor-not-allowed`}
                        >
                          <option value="draft">Entwurf</option>
                          <option value="sent">Versendet</option>
                          <option value="accepted">Angenommen</option>
                          <option value="declined">Abgelehnt</option>
                          <option value="expired">Abgelaufen</option>
                          {quote.status === 'converted' && <option value="converted">Umgewandelt</option>}
                        </select>
                        <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
                          <svg className="w-4 h-4 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {quote.status === 'accepted' && (
                          <button
                            onClick={() => handleConvertClick(quote)}
                            className="p-2 text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                            title="In Rechnung umwandeln"
                          >
                            <ArrowRightCircle size={18} />
                          </button>
                        )}
                        {onPreviewPDF && (
                          <button
                            onClick={() => onPreviewPDF(quote)}
                            className="p-2 text-gray-600 dark:text-gray-400 hover:text-primary dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                            title="PDF Vorschau"
                          >
                            <Eye size={18} />
                          </button>
                        )}
                        {onDownloadPDF && (
                          <button
                            onClick={() => onDownloadPDF(quote)}
                            className="p-2 text-gray-600 dark:text-gray-400 hover:text-success dark:hover:text-green-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                            title="PDF herunterladen"
                          >
                            <Download size={18} />
                          </button>
                        )}
                        <button
                          onClick={() => handleSendEmail(quote)}
                          className="p-2 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                          title="E-Mail senden"
                        >
                          <Mail size={18} />
                        </button>
                        {isDraft ? (
                          <button
                            onClick={() => onEdit(quote)}
                            className="p-2 text-gray-600 dark:text-gray-400 hover:text-primary dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                            title="Bearbeiten"
                          >
                            <Edit size={18} />
                          </button>
                        ) : (
                          <button
                            disabled
                            className="p-2 text-gray-400 dark:text-gray-600 cursor-not-allowed"
                            title="Nur Entwürfe können bearbeitet werden"
                          >
                            <Edit size={18} />
                          </button>
                        )}
                        {isDraft ? (
                          <button
                            onClick={() => handleDeleteClick(quote)}
                            className="p-2 text-gray-600 dark:text-gray-400 hover:text-danger dark:hover:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                            title="Löschen"
                          >
                            <Trash2 size={18} />
                          </button>
                        ) : (
                          <button
                            disabled
                            className="p-2 text-gray-400 dark:text-gray-600 cursor-not-allowed"
                            title="Nur Entwürfe können gelöscht werden"
                          >
                            <Trash2 size={18} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Keine Ergebnisse */}
      {filteredQuotes.length === 0 && (searchQuery || statusFilter !== 'all') && (
        <div className="text-center py-12">
          <p className="text-gray-600 dark:text-gray-400">
            Keine Angebote gefunden
          </p>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={confirmDialogOpen}
        onConfirm={handleDeleteConfirm}
        onCancel={() => {
          setConfirmDialogOpen(false)
          setQuoteToDelete(null)
        }}
        title="Angebot löschen?"
        message={quoteToDelete ? `Möchten Sie das Angebot "${quoteToDelete.quote_number}" wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.` : ''}
        confirmText="Löschen"
        confirmColor="red"
      />

      {/* Convert Confirmation Dialog */}
      <ConfirmDialog
        isOpen={convertDialogOpen}
        onConfirm={handleConvertConfirm}
        onCancel={() => {
          setConvertDialogOpen(false)
          setQuoteToConvert(null)
        }}
        title="In Rechnung umwandeln?"
        message={quoteToConvert ? `Möchten Sie das Angebot "${quoteToConvert.quote_number}" in eine Rechnung umwandeln? Es wird eine neue Rechnung mit den Positionen des Angebots erstellt.` : ''}
        confirmText="Umwandeln"
        confirmColor="blue"
      />

      {/* Send Email Dialog */}
      <SendEmailDialog
        isOpen={emailDialogOpen}
        onClose={() => {
          setEmailDialogOpen(false)
          setSelectedQuoteForEmail(null)
        }}
        invoice={selectedQuoteForEmail}
      />
    </div>
  )
}

export default QuoteList
