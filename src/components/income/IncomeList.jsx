import { useState } from 'react'
import { Edit2, Trash2, FileText, Plus, Download, Receipt, Upload } from 'lucide-react'
import SwipeableCard from '../shared/SwipeableCard'
import { useNavigate } from 'react-router-dom'
import { formatDate } from '../../utils/formatDate'
import { formatCurrency } from '../../utils/formatCurrency'
import { useApp } from '../../context/AppContext'
import { incomeService } from '../../services/incomeService'
import { invoiceService } from '../../services/invoiceService'
import { invoicePdfService } from '../../services/invoicePdfService'
import { storageService } from '../../services/storageService'
import Modal from '../shared/Modal'
import ConfirmDialog from '../shared/ConfirmDialog'
import EmptyState from '../shared/EmptyState'
import IncomeSummary from './IncomeSummary'
import IncomeForm from './IncomeForm'
import logger from '../../utils/logger'

const IncomeList = () => {
  const { income, deleteIncome, loading, refreshData, settings } = useApp()
  const navigate = useNavigate()
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [deletingItem, setDeletingItem] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const [uploadingProofFor, setUploadingProofFor] = useState(null)

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600">Lädt...</p>
        </div>
      </div>
    )
  }

  // Sortiere nach Datum (neueste zuerst)
  const sortedIncome = [...income].sort((a, b) => new Date(b.date) - new Date(a.date))

  // Filtere nach Suchbegriff
  const filteredIncome = sortedIncome.filter(item =>
    item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.occasion.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const handleAdd = () => {
    setEditingItem(null)
    setIsFormOpen(true)
  }

  const handleEdit = (item) => {
    setEditingItem(item)
    setIsFormOpen(true)
  }

  const handleSubmit = () => {
    setIsFormOpen(false)
    setEditingItem(null)
  }

  const handleDeleteClick = (item) => {
    setDeletingId(item.id)
    setDeletingItem(item)
  }

  const handleDelete = async () => {
    if (!deletingId || !deletingItem) return

    setIsDeleting(true)
    try {
      // Datei löschen falls vorhanden
      if (deletingItem.file_path) {
        await storageService.deleteFile(deletingItem.file_path).catch(err => {
          logger.warn('Could not delete file:', err)
        })
      }

      // DB-Eintrag löschen
      await deleteIncome(deletingId)

      setDeletingId(null)
      setDeletingItem(null)
    } catch (error) {
      logger.error('Error deleting income:', error)
      alert('Fehler beim Löschen: ' + error.message)
    } finally {
      setIsDeleting(false)
    }
  }

  const handleFileDownload = async (item) => {
    if (!item.file_path) return

    try {
      await storageService.downloadFile(item.file_path, item.file_name || 'beleg')
    } catch (error) {
      logger.error('Error downloading file:', error)
      alert('Fehler beim Herunterladen der Datei')
    }
  }

  const handleProofUpload = async (item, e) => {
    const file = e.target.files?.[0]
    if (!file) return

    // Validierung
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/heic', 'application/pdf']
    if (!validTypes.includes(file.type)) {
      alert('Bitte wähle ein Bild (JPG, PNG, HEIC) oder PDF')
      return
    }

    const maxSize = 10 * 1024 * 1024 // 10 MB
    if (file.size > maxSize) {
      alert('Datei ist zu groß. Maximum: 10 MB')
      return
    }

    setUploadingProofFor(item.id)

    try {
      // Alte Datei löschen falls vorhanden
      if (item.file_path) {
        await storageService.deleteFile(item.file_path).catch(err => {
          logger.warn('Could not delete old file:', err)
        })
      }

      // Neue Datei hochladen
      const { path, fileName } = await storageService.uploadFile(
        file,
        'income',
        item.id
      )

      // Einnahme aktualisieren
      await incomeService.update(item.id, {
        file_path: path,
        file_name: fileName
      })

      // Daten neu laden
      await refreshData()

      alert('Zahlungsnachweis erfolgreich hochgeladen')
    } catch (error) {
      logger.error('Error uploading proof:', error)
      alert('Fehler beim Hochladen: ' + error.message)
    } finally {
      setUploadingProofFor(null)
    }
  }

  const handleOpenInvoicePDF = async (invoiceId) => {
    try {
      // Vollständige Rechnung laden (mit Customer und Items)
      const invoice = await invoiceService.getById(invoiceId)

      // PDF öffnen
      await invoicePdfService.openInvoice(invoice, settings)
    } catch (error) {
      logger.error('Error opening invoice PDF:', error)
      alert('Fehler beim Öffnen der Rechnung: ' + error.message)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Einnahmen</h2>
        <button
          onClick={handleAdd}
          className="inline-flex items-center gap-2 p-2 md:px-4 md:py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors"
          title="Einnahme hinzufügen"
        >
          <Plus size={18} />
          <span className="hidden md:inline">Einnahme hinzufügen</span>
        </button>
      </div>

      {/* Search */}
      <div>
        <input
          type="text"
          placeholder="Suche nach Auftraggeber oder Törn..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500"
        />
      </div>

      {/* Summary */}
      {income.length > 0 && <IncomeSummary income={filteredIncome} />}

      {/* List */}
      {filteredIncome.length === 0 ? (
        <EmptyState
          title={searchTerm ? 'Keine Einnahmen gefunden' : 'Noch keine Einnahmen'}
          description={searchTerm ? 'Versuche einen anderen Suchbegriff.' : 'Füge deine erste Einnahme hinzu, um loszulegen.'}
          action={
            !searchTerm && (
              <button
                onClick={handleAdd}
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors"
              >
                <Plus size={18} />
                Erste Einnahme hinzufügen
              </button>
            )
          }
        />
      ) : (
        <>
        {/* Mobile Card View */}
        <div className="md:hidden space-y-3">
          {filteredIncome.map((item) => (
            <SwipeableCard
              key={item.id}
              onEdit={!item.invoice_id ? () => handleEdit(item) : undefined}
              onDelete={!item.invoice_id ? () => handleDeleteClick(item) : undefined}
              disabled={!!item.invoice_id}
            >
              <div className="flex items-start justify-between mb-1">
                <span className="text-sm text-gray-500 dark:text-gray-400">{formatDate(item.date)}</span>
                <span className="text-sm font-semibold text-success">{formatCurrency(item.amount)}</span>
              </div>
              <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-1">{item.description}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 mb-2">{item.occasion}</p>
              <div className="flex items-center gap-2 pt-2 border-t border-gray-100 dark:border-gray-700">
                {item.invoice_id && (
                  <button
                    onClick={() => handleOpenInvoicePDF(item.invoice_id)}
                    className="inline-flex items-center gap-1 text-xs px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-full hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors"
                    title="Rechnung als PDF öffnen"
                  >
                    <Receipt size={12} />
                    Rechnung
                  </button>
                )}
                {item.file_path && (
                  <button
                    onClick={() => handleFileDownload(item)}
                    className="p-2 text-primary dark:text-blue-400 hover:text-blue-600 dark:hover:text-blue-300"
                    title="Beleg herunterladen"
                  >
                    <Download size={18} />
                  </button>
                )}
                {!item.file_path && item.invoice_id && (
                  <div className="relative inline-block">
                    <input
                      type="file"
                      onChange={(e) => handleProofUpload(item, e)}
                      accept="image/jpeg,image/jpg,image/png,image/heic,application/pdf"
                      className="hidden"
                      id={`proof-upload-m-${item.id}`}
                      disabled={uploadingProofFor === item.id}
                    />
                    <label
                      htmlFor={`proof-upload-m-${item.id}`}
                      className={`cursor-pointer inline-flex items-center gap-1 text-xs px-2 py-1 rounded ${
                        uploadingProofFor === item.id
                          ? 'bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600'
                          : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 hover:bg-yellow-200 dark:hover:bg-yellow-900/50'
                      } transition-colors`}
                      title="Zahlungsnachweis hochladen"
                    >
                      <Upload size={14} />
                      {uploadingProofFor === item.id ? 'Lädt...' : 'Beleg'}
                    </label>
                  </div>
                )}
                <div className="flex-1" />
                {!item.invoice_id && (
                  <>
                    <button
                      onClick={() => handleEdit(item)}
                      className="p-2 text-gray-600 dark:text-gray-400 hover:text-primary dark:hover:text-blue-400 transition-colors"
                      title="Bearbeiten"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button
                      onClick={() => handleDeleteClick(item)}
                      className="p-2 text-gray-600 dark:text-gray-400 hover:text-danger dark:hover:text-red-400 transition-colors"
                      title="Löschen"
                    >
                      <Trash2 size={18} />
                    </button>
                  </>
                )}
              </div>
            </SwipeableCard>
          ))}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">Datum</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">Auftraggeber</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">Törn/Anlass</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">Betrag</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">Rechnung</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">Beleg</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">Aktionen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {filteredIncome.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 whitespace-nowrap">
                      {formatDate(item.date)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100">
                      {item.description}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {item.occasion}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-success text-right whitespace-nowrap">
                      {formatCurrency(item.amount)}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {item.invoice_id ? (
                        <button
                          onClick={() => handleOpenInvoicePDF(item.invoice_id)}
                          className="inline-flex items-center gap-1 text-xs px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded-full hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors"
                          title="Rechnung als PDF öffnen"
                        >
                          <Receipt size={12} />
                          Rechnung
                        </button>
                      ) : (
                        <span className="text-xs text-gray-400 dark:text-gray-600">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-center">
                      {item.file_path ? (
                        <button
                          onClick={() => handleFileDownload(item)}
                          className="text-primary dark:text-blue-400 hover:text-blue-600 dark:hover:text-blue-300"
                          title="Beleg herunterladen"
                        >
                          <Download size={18} />
                        </button>
                      ) : item.invoice_id ? (
                        <div className="relative inline-block">
                          <input
                            type="file"
                            onChange={(e) => handleProofUpload(item, e)}
                            accept="image/jpeg,image/jpg,image/png,image/heic,application/pdf"
                            className="hidden"
                            id={`proof-upload-${item.id}`}
                            disabled={uploadingProofFor === item.id}
                          />
                          <label
                            htmlFor={`proof-upload-${item.id}`}
                            className={`cursor-pointer inline-flex items-center gap-1 text-xs px-2 py-1 rounded ${
                              uploadingProofFor === item.id
                                ? 'bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-600'
                                : 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 hover:bg-yellow-200 dark:hover:bg-yellow-900/50'
                            } transition-colors`}
                            title="Zahlungsnachweis hochladen"
                          >
                            <Upload size={14} />
                            {uploadingProofFor === item.id ? 'Lädt...' : 'Beleg'}
                          </label>
                        </div>
                      ) : (
                        <span className="text-gray-300 dark:text-gray-600">
                          <FileText size={18} />
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
                        {item.invoice_id ? (
                          <>
                            <button
                              disabled
                              className="p-1 text-gray-300 dark:text-gray-600 cursor-not-allowed"
                              title="Einnahme von Rechnung - nicht bearbeitbar"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              disabled
                              className="p-1 text-gray-300 dark:text-gray-600 cursor-not-allowed"
                              title="Einnahme von Rechnung - nicht löschbar"
                            >
                              <Trash2 size={16} />
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => handleEdit(item)}
                              className="p-1 text-gray-600 dark:text-gray-400 hover:text-primary dark:hover:text-blue-400 transition-colors"
                              title="Bearbeiten"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              onClick={() => handleDeleteClick(item)}
                              className="p-1 text-gray-600 dark:text-gray-400 hover:text-danger dark:hover:text-red-400 transition-colors"
                              title="Löschen"
                            >
                              <Trash2 size={16} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        </>
      )}

      {/* Form Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false)
          setEditingItem(null)
        }}
        title={editingItem ? 'Einnahme bearbeiten' : 'Neue Einnahme'}
      >
        <IncomeForm
          initialData={editingItem}
          onSubmit={handleSubmit}
          onCancel={() => {
            setIsFormOpen(false)
            setEditingItem(null)
          }}
        />
      </Modal>

      {/* Delete Confirm Dialog */}
      <ConfirmDialog
        isOpen={!!deletingId}
        onConfirm={handleDelete}
        onCancel={() => {
          setDeletingId(null)
          setDeletingItem(null)
        }}
        title="Einnahme löschen"
        message="Möchten Sie diese Einnahme wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden."
        confirmText={isDeleting ? 'Löscht...' : 'Löschen'}
        disabled={isDeleting}
      />
    </div>
  )
}

export default IncomeList
