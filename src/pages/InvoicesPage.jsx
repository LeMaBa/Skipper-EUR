import { useState, useEffect } from 'react'
import { Plus, FileText } from 'lucide-react'
import { invoiceService } from '../services/invoiceService'
import { invoicePdfService } from '../services/invoicePdfService'
import { eInvoiceService } from '../services/eInvoiceService'
import { incomeService } from '../services/incomeService'
import { storageService } from '../services/storageService'
import { useApp } from '../context/AppContext'
import logger from '../utils/logger'
import InvoiceList from '../components/invoices/InvoiceList'
import InvoiceForm from '../components/invoices/InvoiceForm'
import Modal from '../components/shared/Modal'
import PaymentProofDialog from '../components/invoices/PaymentProofDialog'

const InvoicesPage = () => {
  const { settings } = useApp()
  const [invoices, setInvoices] = useState([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingInvoice, setEditingInvoice] = useState(null)
  const [paymentProofDialogOpen, setPaymentProofDialogOpen] = useState(false)
  const [pendingStatusChange, setPendingStatusChange] = useState(null)

  useEffect(() => {
    loadInvoices()
  }, [settings.year])

  // Beim Tab-Wechsel auch neu laden
  useEffect(() => {
    loadInvoices()
  }, [])

  const loadInvoices = async () => {
    try {
      setLoading(true)
      const data = await invoiceService.getAll(settings.year)
      setInvoices(data)
    } catch (error) {
      logger.error('Error loading invoices:', error)
      alert('Fehler beim Laden der Rechnungen')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = () => {
    setEditingInvoice(null)
    setIsModalOpen(true)
  }

  const handleEdit = (invoice) => {
    setEditingInvoice(invoice)
    setIsModalOpen(true)
  }

  const handleSubmit = async (invoiceData, items) => {
    try {
      if (editingInvoice) {
        // Update
        const updated = await invoiceService.update(editingInvoice.id, invoiceData)
        await invoiceService.saveItems(editingInvoice.id, items)

        // Neu laden um Items zu bekommen
        const refreshed = await invoiceService.getById(editingInvoice.id)
        setInvoices(invoices.map(inv => inv.id === editingInvoice.id ? refreshed : inv))
      } else {
        // Create
        const created = await invoiceService.create(invoiceData)
        await invoiceService.saveItems(created.id, items)

        // Neu laden um Items zu bekommen
        const refreshed = await invoiceService.getById(created.id)
        setInvoices([refreshed, ...invoices])
      }

      setIsModalOpen(false)
      setEditingInvoice(null)
    } catch (error) {
      logger.error('Error saving invoice:', error)
      throw error
    }
  }

  const handleDelete = async (id) => {
    try {
      await invoiceService.delete(id)
      setInvoices(invoices.filter(inv => inv.id !== id))
    } catch (error) {
      logger.error('Error deleting invoice:', error)
      alert('Fehler beim Löschen: ' + error.message)
    }
  }

  const handleChangeStatus = async (id, status) => {
    // Spezialfall: Wechsel zu "Bezahlt" → Zahlungsnachweis-Dialog öffnen
    if (status === 'paid') {
      const invoice = invoices.find(inv => inv.id === id)
      setPendingStatusChange({ id, status, invoice })
      setPaymentProofDialogOpen(true)
      return
    }

    // Für alle anderen Status-Änderungen: Normal fortfahren
    await performStatusChange(id, status)
  }

  const performStatusChange = async (id, status, paymentProofFile = null) => {
    try {
      // Optimistisches Update: Sofort UI aktualisieren
      setInvoices(invoices.map(inv =>
        inv.id === id
          ? {
              ...inv,
              status,
              // Bei "sent": locked und hash werden vom Trigger gesetzt
              locked: status === 'sent' ? true : inv.locked
            }
          : inv
      ))

      // Backend Update
      await invoiceService.updateStatus(id, status)

      // Wenn Zahlungsnachweis hochgeladen wurde, zur Einnahme hinzufügen
      if (paymentProofFile && status === 'paid') {
        try {
          // Einnahme finden, die gerade für diese Rechnung erstellt wurde
          const income = await incomeService.getByInvoiceId(id)

          if (income) {
            // Datei hochladen
            const { path, fileName } = await storageService.uploadFile(
              paymentProofFile,
              'income',
              income.id
            )

            // Einnahme mit Beleg-Pfad aktualisieren
            await incomeService.update(income.id, {
              file_path: path,
              file_name: fileName
            })

            logger.info('Zahlungsnachweis erfolgreich hochgeladen')
          }
        } catch (error) {
          logger.error('Fehler beim Hochladen des Zahlungsnachweises:', error)
          // Nicht kritisch - Status wurde bereits geändert
          alert('Status geändert, aber Fehler beim Hochladen des Belegs: ' + error.message)
        }
      }

      // Liste neu laden um finale Daten zu bekommen
      await loadInvoices()

      if (status === 'sent') {
        setTimeout(() => loadInvoices(), 1500)
        setTimeout(() => loadInvoices(), 3500)
      }
    } catch (error) {
      logger.error('Error changing status:', error)
      alert('Fehler beim Ändern des Status: ' + error.message)
      // Bei Fehler: Liste neu laden um korrekten Status wiederherzustellen
      await loadInvoices()
    }
  }

  const handlePaymentProofSubmit = async (file) => {
    if (!pendingStatusChange) return

    const { id, status } = pendingStatusChange

    setPaymentProofDialogOpen(false)
    setPendingStatusChange(null)

    await performStatusChange(id, status, file)
  }

  const handleDownloadPDF = async (invoice) => {
    try {
      await invoicePdfService.downloadInvoice(invoice, settings)
    } catch (error) {
      logger.error('PDF Export Error:', error)
      alert('Fehler beim PDF-Export: ' + error.message)
    }
  }

  const handlePreviewPDF = async (invoice) => {
    try {
      await invoicePdfService.openInvoice(invoice, settings)
    } catch (error) {
      logger.error('PDF Preview Error:', error)
      alert('Fehler bei der PDF-Vorschau: ' + error.message)
    }
  }

  const handleDownloadXRechnung = async (invoice) => {
    try {
      await eInvoiceService.downloadXRechnung(invoice, settings)
    } catch (error) {
      logger.error('XRechnung Export Error:', error)
      alert('Fehler beim XRechnung-Export: ' + error.message)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Lädt Rechnungen...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-primary/10 dark:bg-primary/20 p-3 rounded-lg">
            <FileText size={24} className="text-primary dark:text-blue-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Rechnungen</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {invoices.length} {invoices.length === 1 ? 'Rechnung' : 'Rechnungen'} in {settings.year}
            </p>
          </div>
        </div>

        <button
          onClick={handleCreate}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors"
        >
          <Plus size={20} />
          Neue Rechnung
        </button>
      </div>

      {/* Liste */}
      <InvoiceList
        invoices={invoices}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onChangeStatus={handleChangeStatus}
        onPreviewPDF={handlePreviewPDF}
        onDownloadPDF={handleDownloadPDF}
        onDownloadXRechnung={handleDownloadXRechnung}
        onDunningComplete={loadInvoices}
      />

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setEditingInvoice(null)
        }}
        title={editingInvoice ? 'Rechnung bearbeiten' : 'Neue Rechnung'}
        size="lg"
      >
        <InvoiceForm
          initialData={editingInvoice}
          onSubmit={handleSubmit}
          onCancel={() => {
            setIsModalOpen(false)
            setEditingInvoice(null)
          }}
        />
      </Modal>

      {/* Zahlungsnachweis Dialog */}
      <PaymentProofDialog
        isOpen={paymentProofDialogOpen}
        onClose={() => {
          setPaymentProofDialogOpen(false)
          setPendingStatusChange(null)
        }}
        onSubmit={handlePaymentProofSubmit}
        invoiceNumber={pendingStatusChange?.invoice?.invoice_number || ''}
      />
    </div>
  )
}

export default InvoicesPage
