import { useState } from 'react'
import { Edit2, Trash2, FileText, Plus, Filter, Download } from 'lucide-react'
import { formatDate } from '../../utils/formatDate'
import { formatCurrency } from '../../utils/formatCurrency'
import { useApp } from '../../context/AppContext'
import { storageService } from '../../services/storageService'
import { CATEGORIES } from '../../utils/constants'
import Modal from '../shared/Modal'
import ConfirmDialog from '../shared/ConfirmDialog'
import EmptyState from '../shared/EmptyState'
import ExpenseSummary from './ExpenseSummary'
import CategorySummary from './CategorySummary'
import ExpenseForm from './ExpenseForm'
import CategoryBadge from './CategoryBadge'

const ExpenseList = () => {
  const { expenses, deleteExpense, loading } = useApp()
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [deletingItem, setDeletingItem] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)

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
  const sortedExpenses = [...expenses].sort((a, b) => new Date(b.date) - new Date(a.date))

  // Filtere nach Suchbegriff und Kategorie
  const filteredExpenses = sortedExpenses.filter(item => {
    const matchesSearch = item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.receipt_no?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = !selectedCategory || item.category === selectedCategory
    return matchesSearch && matchesCategory
  })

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
          console.warn('Could not delete file:', err)
        })
      }

      // DB-Eintrag löschen
      await deleteExpense(deletingId)

      setDeletingId(null)
      setDeletingItem(null)
    } catch (error) {
      console.error('Error deleting expense:', error)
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
      console.error('Error downloading file:', error)
      alert('Fehler beim Herunterladen der Datei')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Ausgaben</h2>
        <button
          onClick={handleAdd}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors"
        >
          <Plus size={18} />
          Ausgabe hinzufügen
        </button>
      </div>

      {/* Search and Filter */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <input
          type="text"
          placeholder="Suche nach Beschreibung oder Beleg-Nr..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500"
        />
        <div className="relative">
          <Filter size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent appearance-none"
          >
            <option value="">Alle Kategorien</option>
            {Object.values(CATEGORIES).map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Summary */}
      {expenses.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ExpenseSummary expenses={filteredExpenses} />
          <CategorySummary expenses={expenses} />
        </div>
      )}

      {/* List */}
      {filteredExpenses.length === 0 ? (
        <EmptyState
          title={searchTerm || selectedCategory ? 'Keine Ausgaben gefunden' : 'Noch keine Ausgaben'}
          description={searchTerm || selectedCategory ? 'Versuche einen anderen Suchbegriff oder Filter.' : 'Füge deine erste Ausgabe hinzu, um loszulegen.'}
          action={
            !searchTerm && !selectedCategory && (
              <button
                onClick={handleAdd}
                className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors"
              >
                <Plus size={18} />
                Erste Ausgabe hinzufügen
              </button>
            )
          }
        />
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">Datum</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">Beschreibung</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">Kategorie</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">Beleg-Nr.</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">Betrag</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">Beleg</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">Aktionen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {filteredExpenses.map((item) => (
                  <tr key={item.id} className="hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100 whitespace-nowrap">
                      {formatDate(item.date)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900 dark:text-gray-100">
                      {item.description}
                    </td>
                    <td className="px-4 py-3">
                      <CategoryBadge category={item.category} size="sm" />
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-600 dark:text-gray-400">
                      {item.receipt_no}
                    </td>
                    <td className="px-4 py-3 text-sm font-semibold text-danger text-right whitespace-nowrap">
                      {formatCurrency(item.amount)}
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
                      ) : (
                        <span className="text-gray-300 dark:text-gray-600">
                          <FileText size={18} />
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-center gap-2">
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
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Form Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false)
          setEditingItem(null)
        }}
        title={editingItem ? 'Ausgabe bearbeiten' : 'Neue Ausgabe'}
      >
        <ExpenseForm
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
        title="Ausgabe löschen"
        message="Möchten Sie diese Ausgabe wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden."
        confirmText={isDeleting ? 'Löscht...' : 'Löschen'}
        disabled={isDeleting}
      />
    </div>
  )
}

export default ExpenseList
