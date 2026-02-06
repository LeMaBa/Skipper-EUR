import { useState, useRef, useEffect } from 'react'
import { Search, Edit, Trash2, Eye, Download, CheckCircle, Clock, Send, XCircle, AlertCircle, FileText, Lock, History, Mail, ChevronDown, AlertTriangle } from 'lucide-react'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDate } from '../../utils/formatDate'
import Modal from '../shared/Modal'
import ConfirmDialog from '../shared/ConfirmDialog'
import InvoiceAuditTrail from './InvoiceAuditTrail'
import SendEmailDialog from '../email/SendEmailDialog'
import EmailHistory from '../email/EmailHistory'
import DunningButton from '../dunning/DunningButton'
import DunningDialog from '../dunning/DunningDialog'
import DunningHistory from '../dunning/DunningHistory'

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
  paid: {
    label: 'Bezahlt',
    icon: CheckCircle,
    color: 'text-green-600 dark:text-green-400',
    bgColor: 'bg-green-100 dark:bg-green-900/30',
    borderColor: 'border-green-300 dark:border-green-800'
  },
  overdue: {
    label: 'Überfällig',
    icon: AlertCircle,
    color: 'text-orange-600 dark:text-orange-400',
    bgColor: 'bg-orange-100 dark:bg-orange-900/30',
    borderColor: 'border-orange-300 dark:border-orange-800'
  },
  cancelled: {
    label: 'Storniert',
    icon: XCircle,
    color: 'text-red-600 dark:text-red-400',
    bgColor: 'bg-red-100 dark:bg-red-900/30',
    borderColor: 'border-red-300 dark:border-red-800'
  }
}

const InvoiceList = ({ invoices, onEdit, onDelete, onChangeStatus, onDownloadPDF, onPreviewPDF, onDunningComplete, onDownloadXRechnung }) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [auditModalOpen, setAuditModalOpen] = useState(false)
  const [selectedInvoiceId, setSelectedInvoiceId] = useState(null)
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false)
  const [invoiceToDelete, setInvoiceToDelete] = useState(null)
  const [emailDialogOpen, setEmailDialogOpen] = useState(false)
  const [emailHistoryOpen, setEmailHistoryOpen] = useState(false)
  const [selectedInvoiceForEmail, setSelectedInvoiceForEmail] = useState(null)
  const [dunningDialogOpen, setDunningDialogOpen] = useState(false)
  const [dunningHistoryOpen, setDunningHistoryOpen] = useState(false)
  const [selectedInvoiceForDunning, setSelectedInvoiceForDunning] = useState(null)
  const [downloadDropdownOpen, setDownloadDropdownOpen] = useState(null)
  const downloadDropdownRef = useRef(null)

  // Close download dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (downloadDropdownRef.current && !downloadDropdownRef.current.contains(e.target)) {
        setDownloadDropdownOpen(null)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const filteredInvoices = invoices.filter(invoice => {
    const query = searchQuery.toLowerCase()
    const matchesSearch =
      invoice.invoice_number?.toLowerCase().includes(query) ||
      invoice.customer?.name?.toLowerCase().includes(query) ||
      invoice.customer?.company?.toLowerCase().includes(query)

    const matchesStatus = statusFilter === 'all' || invoice.status === statusFilter

    return matchesSearch && matchesStatus
  })

  const handleDeleteClick = (invoice) => {
    setInvoiceToDelete(invoice)
    setConfirmDialogOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (invoiceToDelete) {
      await onDelete(invoiceToDelete.id)
      setInvoiceToDelete(null)
    }
  }

  const handleShowAudit = (invoiceId) => {
    setSelectedInvoiceId(invoiceId)
    setAuditModalOpen(true)
  }

  const handleSendEmail = (invoice) => {
    setSelectedInvoiceForEmail(invoice)
    setEmailDialogOpen(true)
  }

  const handleShowEmailHistory = (invoice) => {
    setSelectedInvoiceForEmail(invoice)
    setEmailHistoryOpen(true)
  }

  const handleDunning = (invoice) => {
    setSelectedInvoiceForDunning(invoice)
    setDunningDialogOpen(true)
  }

  const handleShowDunningHistory = (invoice) => {
    setSelectedInvoiceForDunning(invoice)
    setDunningHistoryOpen(true)
  }

  if (invoices.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-12 text-center">
        <Eye size={48} className="text-gray-400 dark:text-gray-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Noch keine Rechnungen
        </h3>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Erstellen Sie Ihre erste Rechnung für einen Kunden
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Suche */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500" size={20} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechnungen suchen..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          />
        </div>

        {/* Status Filter */}
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
        >
          <option value="all">Alle Status</option>
          <option value="draft">Entwurf</option>
          <option value="sent">Versendet</option>
          <option value="paid">Bezahlt</option>
          <option value="overdue">Überfällig</option>
          <option value="cancelled">Storniert</option>
        </select>
      </div>

      {/* Mobile Card View */}
      <div className="md:hidden space-y-3">
        {filteredInvoices.map((invoice) => {
          const config = statusConfig[invoice.status] || statusConfig.draft
          const StatusIcon = config.icon
          const isDraft = !invoice.locked && invoice.status === 'draft'

          return (
            <div key={invoice.id} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
              <div className="flex items-start justify-between mb-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-900 dark:text-white">{invoice.invoice_number}</span>
                  {invoice.e_invoice_format === 'zugferd' && (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-800">
                      ZUGFeRD
                    </span>
                  )}
                  {invoice.e_invoice_format === 'xrechnung' && (
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                      XRechnung
                    </span>
                  )}
                </div>
                <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full ${config.bgColor} ${config.color}`}>
                  <StatusIcon size={12} />
                  {config.label}
                </span>
              </div>
              <p className="text-sm font-medium text-gray-900 dark:text-white">{invoice.customer?.name || 'Unbekannt'}</p>
              {invoice.customer?.company && (
                <p className="text-xs text-gray-500 dark:text-gray-400">{invoice.customer.company}</p>
              )}
              <div className="flex items-center justify-between mt-2 mb-2">
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  {formatDate(invoice.invoice_date)} — fällig {formatDate(invoice.due_date)}
                </span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">{formatCurrency(invoice.total_amount)}</span>
              </div>
              <div className="flex items-center gap-1 pt-2 border-t border-gray-100 dark:border-gray-700">
                <select
                  value={invoice.status}
                  onChange={(e) => onChangeStatus(invoice.id, e.target.value)}
                  className={`text-xs font-medium px-2 py-1.5 rounded-lg border ${config.color} border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 cursor-pointer appearance-none`}
                >
                  <option value="draft">Entwurf</option>
                  <option value="sent">Versendet</option>
                  <option value="paid">Bezahlt</option>
                  <option value="overdue">Überfällig</option>
                  <option value="cancelled">Storniert</option>
                </select>
                <div className="flex-1" />
                {onPreviewPDF && (
                  <button
                    onClick={() => onPreviewPDF(invoice)}
                    className="p-2 text-gray-600 dark:text-gray-400 hover:text-primary dark:hover:text-blue-400 rounded transition-colors"
                    title="PDF Vorschau"
                  >
                    <Eye size={18} />
                  </button>
                )}
                {onDownloadPDF && (
                  <button
                    onClick={() => onDownloadPDF(invoice)}
                    className="p-2 text-gray-600 dark:text-gray-400 hover:text-success dark:hover:text-green-400 rounded transition-colors"
                    title="PDF herunterladen"
                  >
                    <Download size={18} />
                  </button>
                )}
                <button
                  onClick={() => handleSendEmail(invoice)}
                  className="p-2 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 rounded transition-colors"
                  title="E-Mail senden"
                >
                  <Mail size={18} />
                </button>
                {isDraft ? (
                  <>
                    <button
                      onClick={() => onEdit(invoice)}
                      className="p-2 text-gray-600 dark:text-gray-400 hover:text-primary dark:hover:text-blue-400 rounded transition-colors"
                      title="Bearbeiten"
                    >
                      <Edit size={18} />
                    </button>
                    <button
                      onClick={() => handleDeleteClick(invoice)}
                      className="p-2 text-gray-600 dark:text-gray-400 hover:text-danger dark:hover:text-red-400 rounded transition-colors"
                      title="Löschen"
                    >
                      <Trash2 size={18} />
                    </button>
                  </>
                ) : (
                  <button
                    disabled
                    className="p-2 text-gray-400 dark:text-gray-600 cursor-not-allowed"
                    title="Gesperrt"
                  >
                    <Lock size={18} />
                  </button>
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
                  Fällig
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
              {filteredInvoices.map((invoice) => {
                const config = statusConfig[invoice.status] || statusConfig.draft
                const StatusIcon = config.icon

                return (
                  <tr key={invoice.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-gray-900 dark:text-white">
                          {invoice.invoice_number}
                        </span>
                        {invoice.e_invoice_format === 'zugferd' && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-400 border border-purple-200 dark:border-purple-800">
                            ZUGFeRD
                          </span>
                        )}
                        {invoice.e_invoice_format === 'xrechnung' && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
                            XRechnung
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div>
                        <div className="font-medium text-gray-900 dark:text-white">
                          {invoice.customer?.name || 'Unbekannt'}
                        </div>
                        {invoice.customer?.company && (
                          <div className="text-sm text-gray-500 dark:text-gray-400">
                            {invoice.customer.company}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                      {formatDate(invoice.invoice_date)}
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                      {formatDate(invoice.due_date)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-900 dark:text-white">
                      {formatCurrency(invoice.total_amount)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="relative">
                        <select
                          value={invoice.status}
                          onChange={(e) => onChangeStatus(invoice.id, e.target.value)}
                          className={`text-xs font-medium px-3 py-1.5 pr-8 rounded-lg border ${config.color} border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 focus:ring-2 focus:ring-primary focus:border-transparent cursor-pointer appearance-none`}
                        >
                          <option value="draft">Entwurf</option>
                          <option value="sent">Versendet</option>
                          <option value="paid">Bezahlt</option>
                          <option value="overdue">Überfällig</option>
                          <option value="cancelled">Storniert</option>
                        </select>
                        {/* Custom Dropdown Arrow */}
                        <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
                          <svg className="w-4 h-4 text-gray-400 dark:text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleShowAudit(invoice.id)}
                          className="p-2 text-gray-600 dark:text-gray-400 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                          title="Änderungshistorie"
                        >
                          <History size={18} />
                        </button>
                        {onPreviewPDF && (
                          <button
                            onClick={() => onPreviewPDF(invoice)}
                            className="p-2 text-gray-600 dark:text-gray-400 hover:text-primary dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                            title="PDF Vorschau"
                          >
                            <Eye size={18} />
                          </button>
                        )}
                        {onDownloadPDF && !invoice.e_invoice_format && (
                          <button
                            onClick={() => onDownloadPDF(invoice)}
                            className="p-2 text-gray-600 dark:text-gray-400 hover:text-success dark:hover:text-green-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                            title="PDF herunterladen"
                          >
                            <Download size={18} />
                          </button>
                        )}
                        {onDownloadPDF && invoice.e_invoice_format && (
                          <div className="relative" ref={downloadDropdownOpen === invoice.id ? downloadDropdownRef : null}>
                            <button
                              onClick={() => setDownloadDropdownOpen(downloadDropdownOpen === invoice.id ? null : invoice.id)}
                              className="inline-flex items-center gap-0.5 p-2 text-gray-600 dark:text-gray-400 hover:text-success dark:hover:text-green-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                              title="Download-Optionen"
                            >
                              <Download size={18} />
                              <ChevronDown size={12} />
                            </button>
                            {downloadDropdownOpen === invoice.id && (
                              <div className="absolute right-0 top-full mt-1 w-52 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50">
                                <button
                                  onClick={() => { onDownloadPDF(invoice); setDownloadDropdownOpen(null); }}
                                  className="w-full text-left px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-t-lg"
                                >
                                  PDF herunterladen
                                </button>
                                {invoice.e_invoice_format === 'zugferd' && (
                                  <button
                                    onClick={() => { onDownloadPDF(invoice); setDownloadDropdownOpen(null); }}
                                    className="w-full text-left px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700"
                                  >
                                    ZUGFeRD-PDF herunterladen
                                  </button>
                                )}
                                {invoice.e_invoice_format === 'xrechnung' && onDownloadXRechnung && (
                                  <button
                                    onClick={() => { onDownloadXRechnung(invoice); setDownloadDropdownOpen(null); }}
                                    className="w-full text-left px-3 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-b-lg"
                                  >
                                    XRechnung-XML herunterladen
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                        {invoice.status === 'overdue' && (
                          <DunningButton
                            invoice={invoice}
                            onClick={handleDunning}
                          />
                        )}
                        <button
                          onClick={() => handleSendEmail(invoice)}
                          className="p-2 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                          title="E-Mail senden"
                        >
                          <Mail size={18} />
                        </button>
                        {invoice.locked || invoice.status !== 'draft' ? (
                          <button
                            disabled
                            className="p-2 text-gray-400 dark:text-gray-600 cursor-not-allowed"
                            title="Rechnung ist gesperrt"
                          >
                            <Lock size={18} />
                          </button>
                        ) : (
                          <button
                            onClick={() => onEdit(invoice)}
                            className="p-2 text-gray-600 dark:text-gray-400 hover:text-primary dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                            title="Bearbeiten"
                          >
                            <Edit size={18} />
                          </button>
                        )}
                        {invoice.locked || invoice.status !== 'draft' ? (
                          <button
                            disabled
                            className="p-2 text-gray-400 dark:text-gray-600 cursor-not-allowed"
                            title="Gesperrte Rechnungen können nicht gelöscht werden"
                          >
                            <Trash2 size={18} />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleDeleteClick(invoice)}
                            className="p-2 text-gray-600 dark:text-gray-400 hover:text-danger dark:hover:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                            title="Löschen"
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
      {filteredInvoices.length === 0 && (searchQuery || statusFilter !== 'all') && (
        <div className="text-center py-12">
          <p className="text-gray-600 dark:text-gray-400">
            Keine Rechnungen gefunden
          </p>
        </div>
      )}

      {/* Audit Trail Modal */}
      <Modal
        isOpen={auditModalOpen}
        onClose={() => {
          setAuditModalOpen(false)
          setSelectedInvoiceId(null)
        }}
        title="Änderungshistorie"
        size="lg"
      >
        {selectedInvoiceId && <InvoiceAuditTrail invoiceId={selectedInvoiceId} />}
      </Modal>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={confirmDialogOpen}
        onConfirm={handleDeleteConfirm}
        onCancel={() => {
          setConfirmDialogOpen(false)
          setInvoiceToDelete(null)
        }}
        title="Rechnung löschen?"
        message={invoiceToDelete ? `Möchten Sie die Rechnung "${invoiceToDelete.invoice_number}" wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.` : ''}
        confirmText="Löschen"
        confirmColor="red"
      />

      {/* Send Email Dialog */}
      <SendEmailDialog
        isOpen={emailDialogOpen}
        onClose={() => {
          setEmailDialogOpen(false)
          setSelectedInvoiceForEmail(null)
        }}
        invoice={selectedInvoiceForEmail}
      />

      {/* Email History Modal */}
      <Modal
        isOpen={emailHistoryOpen}
        onClose={() => {
          setEmailHistoryOpen(false)
          setSelectedInvoiceForEmail(null)
        }}
        title={`E-Mail-Verlauf - ${selectedInvoiceForEmail?.invoice_number || ''}`}
        size="md"
      >
        {selectedInvoiceForEmail && <EmailHistory invoiceId={selectedInvoiceForEmail.id} />}
      </Modal>

      {/* Dunning Dialog */}
      <DunningDialog
        isOpen={dunningDialogOpen}
        onClose={() => {
          setDunningDialogOpen(false)
          setSelectedInvoiceForDunning(null)
        }}
        invoice={selectedInvoiceForDunning}
        onDunningComplete={onDunningComplete}
      />

      {/* Dunning History Modal */}
      <Modal
        isOpen={dunningHistoryOpen}
        onClose={() => {
          setDunningHistoryOpen(false)
          setSelectedInvoiceForDunning(null)
        }}
        title={`Mahnhistorie - ${selectedInvoiceForDunning?.invoice_number || ''}`}
        size="md"
      >
        {selectedInvoiceForDunning && <DunningHistory invoiceId={selectedInvoiceForDunning.id} />}
      </Modal>
    </div>
  )
}

export default InvoiceList
