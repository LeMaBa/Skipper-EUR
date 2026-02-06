import { useState, useEffect } from 'react'
import { Plus, ClipboardList } from 'lucide-react'
import { quoteService } from '../services/quoteService'
import { quotePdfService } from '../services/quotePdfService'
import { useApp } from '../context/AppContext'
import logger from '../utils/logger'
import QuoteList from '../components/quotes/QuoteList'
import QuoteForm from '../components/quotes/QuoteForm'
import Modal from '../components/shared/Modal'

const QuotesPage = () => {
  const { settings } = useApp()
  const [quotes, setQuotes] = useState([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingQuote, setEditingQuote] = useState(null)

  useEffect(() => {
    loadQuotes()
  }, [settings.year])

  useEffect(() => {
    loadQuotes()
  }, [])

  const loadQuotes = async () => {
    try {
      setLoading(true)
      const data = await quoteService.getAll(settings.year)
      setQuotes(data)
    } catch (error) {
      logger.error('Error loading quotes:', error)
      alert('Fehler beim Laden der Angebote')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = () => {
    setEditingQuote(null)
    setIsModalOpen(true)
  }

  const handleEdit = (quote) => {
    setEditingQuote(quote)
    setIsModalOpen(true)
  }

  const handleSubmit = async (quoteData, items) => {
    try {
      if (editingQuote) {
        await quoteService.update(editingQuote.id, quoteData)
        await quoteService.saveItems(editingQuote.id, items)

        const refreshed = await quoteService.getById(editingQuote.id)
        setQuotes(quotes.map(q => q.id === editingQuote.id ? refreshed : q))
      } else {
        const created = await quoteService.create(quoteData)
        await quoteService.saveItems(created.id, items)

        const refreshed = await quoteService.getById(created.id)
        setQuotes([refreshed, ...quotes])
      }

      setIsModalOpen(false)
      setEditingQuote(null)
    } catch (error) {
      logger.error('Error saving quote:', error)
      throw error
    }
  }

  const handleDelete = async (id) => {
    try {
      await quoteService.delete(id)
      setQuotes(quotes.filter(q => q.id !== id))
    } catch (error) {
      logger.error('Error deleting quote:', error)
      alert('Fehler beim Löschen: ' + error.message)
    }
  }

  const handleChangeStatus = async (id, status) => {
    try {
      setQuotes(quotes.map(q =>
        q.id === id ? { ...q, status } : q
      ))

      await quoteService.updateStatus(id, status)
      await loadQuotes()
    } catch (error) {
      logger.error('Error changing status:', error)
      alert('Fehler beim Ändern des Status: ' + error.message)
      await loadQuotes()
    }
  }

  const handleConvertToInvoice = async (quoteId) => {
    try {
      const invoice = await quoteService.convertToInvoice(quoteId)
      alert(`Rechnung ${invoice.invoice_number} wurde erfolgreich erstellt!`)
      await loadQuotes()
    } catch (error) {
      logger.error('Error converting quote:', error)
      alert('Fehler beim Umwandeln: ' + error.message)
    }
  }

  const handleDownloadPDF = async (quote) => {
    try {
      await quotePdfService.downloadQuote(quote, settings)
    } catch (error) {
      logger.error('PDF Export Error:', error)
      alert('Fehler beim PDF-Export: ' + error.message)
    }
  }

  const handlePreviewPDF = async (quote) => {
    try {
      await quotePdfService.openQuote(quote, settings)
    } catch (error) {
      logger.error('PDF Preview Error:', error)
      alert('Fehler bei der PDF-Vorschau: ' + error.message)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Lädt Angebote...</p>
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
            <ClipboardList size={24} className="text-primary dark:text-blue-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Angebote</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {quotes.length} {quotes.length === 1 ? 'Angebot' : 'Angebote'} in {settings.year}
            </p>
          </div>
        </div>

        <button
          onClick={handleCreate}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors"
        >
          <Plus size={20} />
          Neues Angebot
        </button>
      </div>

      {/* Liste */}
      <QuoteList
        quotes={quotes}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onChangeStatus={handleChangeStatus}
        onPreviewPDF={handlePreviewPDF}
        onDownloadPDF={handleDownloadPDF}
        onConvertToInvoice={handleConvertToInvoice}
      />

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setEditingQuote(null)
        }}
        title={editingQuote ? 'Angebot bearbeiten' : 'Neues Angebot'}
        size="lg"
      >
        <QuoteForm
          initialData={editingQuote}
          onSubmit={handleSubmit}
          onCancel={() => {
            setIsModalOpen(false)
            setEditingQuote(null)
          }}
        />
      </Modal>
    </div>
  )
}

export default QuotesPage
