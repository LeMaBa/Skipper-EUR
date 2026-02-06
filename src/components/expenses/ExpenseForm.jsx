import { useState, useEffect } from 'react'
import { Plus, Info } from 'lucide-react'
import { formatDateForInput } from '../../utils/formatDate'
import { generateReceiptNo } from '../../utils/generateReceiptNo'
import CurrencyInput from '../shared/CurrencyInput'
import FileUpload from '../shared/FileUpload'
import { useApp } from '../../context/AppContext'
import { useAuth } from '../../context/AuthContext'
import { storageService } from '../../services/storageService'
import { ocrService } from '../../services/ocrService'
import logger from '../../utils/logger'

// Standard-Farben für neue Kategorien
const DEFAULT_COLORS = [
  '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6',
  '#EF4444', '#EC4899', '#06B6D4', '#84CC16'
]

const ExpenseForm = ({ initialData, onSubmit, onCancel }) => {
  const { expenses, categories, addExpense, updateExpense, addCategory } = useApp()
  const { user } = useAuth()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    date: '',
    description: '',
    category: '',
    receipt_no: '',
    amount: 0
  })

  const [errors, setErrors] = useState({})
  const [uploadedFile, setUploadedFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [isScanning, setIsScanning] = useState(false)
  const [showNewCategory, setShowNewCategory] = useState(false)
  const [newCategoryName, setNewCategoryName] = useState('')

  const isImport = initialData && !initialData.id

  useEffect(() => {
    if (initialData?.id) {
      // Bearbeiten: bestehende Ausgabe
      setFormData({
        date: formatDateForInput(initialData.date),
        description: initialData.description || '',
        category: initialData.category || '',
        receipt_no: initialData.receipt_no || '',
        amount: initialData.amount || 0
      })

      // Signierte URL für Preview holen falls Datei vorhanden
      if (initialData.file_path) {
        storageService.getFileUrl(initialData.file_path).then(url => {
          setPreviewUrl(url)
        }).catch(err => {
          logger.error('Error loading file preview:', err)
        })
      }
    } else if (initialData && !initialData.id) {
      // Import: Daten vorausfüllen (neuer Eintrag)
      setFormData({
        date: initialData.date || '',
        description: initialData.description || '',
        category: initialData.category || '',
        receipt_no: initialData.receipt_no || '',
        amount: initialData.amount || 0
      })

      // Importierte Datei als Upload setzen
      if (initialData._importedFile) {
        setUploadedFile(initialData._importedFile)
        setPreviewUrl(URL.createObjectURL(initialData._importedFile))
      }
    } else {
      // Neu: Auto-generate receipt number
      setFormData(prev => ({
        ...prev,
        receipt_no: generateReceiptNo(expenses)
      }))
    }
  }, [initialData, expenses])

  const validate = () => {
    const newErrors = {}

    if (!formData.date) {
      newErrors.date = 'Datum ist erforderlich'
    } else if (new Date(formData.date) > new Date()) {
      newErrors.date = 'Datum darf nicht in der Zukunft liegen'
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Beschreibung ist erforderlich'
    }

    if (!formData.category) {
      newErrors.category = 'Kategorie ist erforderlich'
    }

    if (!formData.receipt_no.trim()) {
      newErrors.receipt_no = 'Beleg-Nr. ist erforderlich'
    }

    if (!formData.amount || formData.amount <= 0) {
      newErrors.amount = 'Betrag muss größer als 0 sein'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    setLoading(true)
    try {
      let result

      if (initialData?.id) {
        // Update existing expense
        result = await updateExpense(initialData.id, formData)

        // Falls neue Datei hochgeladen wurde
        if (uploadedFile) {
          // Alte Datei löschen falls vorhanden
          if (initialData.file_path) {
            await storageService.deleteFile(initialData.file_path).catch(err => {
              logger.warn('Could not delete old file:', err)
            })
          }

          // Neue Datei hochladen
          const { path, fileName } = await storageService.uploadFile(
            uploadedFile,
            'expenses',
            initialData.id
          )

          // Expense mit neuer file_path & file_name updaten
          result = await updateExpense(initialData.id, {
            file_path: path,
            file_name: fileName
          })
        }
      } else {
        // Neue Ausgabe erstellen
        result = await addExpense(formData)

        // Datei hochladen falls vorhanden
        if (uploadedFile && result) {
          const { path, fileName } = await storageService.uploadFile(
            uploadedFile,
            'expenses',
            result.id
          )

          // Expense mit file_path & file_name updaten
          result = await updateExpense(result.id, {
            file_path: path,
            file_name: fileName
          })
        }
      }

      onSubmit(result)
    } catch (error) {
      logger.error('Error saving expense:', error)
      alert('Fehler beim Speichern der Ausgabe: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  const handleFileSelect = (file) => {
    setUploadedFile(file)
    // Preview URL für neu hochgeladene Datei
    if (file) {
      const url = URL.createObjectURL(file)
      setPreviewUrl(url)
    }
  }

  const handleFileRemove = () => {
    setUploadedFile(null)
    setPreviewUrl(null)
  }

  const handleScanReceipt = async (file) => {
    setIsScanning(true)
    try {
      const result = await ocrService.extractFromImage(file)
      if (result.success && result.data) {
        // Prüfen ob die erkannte Kategorie existiert
        const recognizedCategory = result.data.category
        const categoryExists = categories.some(c => c.name === recognizedCategory)

        setFormData(prev => ({
          ...prev,
          date: result.data.date || prev.date,
          description: result.data.vendor || result.data.description || prev.description,
          amount: result.data.amount || prev.amount,
          category: categoryExists ? recognizedCategory : prev.category
        }))
      } else {
        alert('OCR-Erkennung fehlgeschlagen: ' + (result.error || 'Unbekannter Fehler'))
      }
    } catch (error) {
      logger.error('OCR Error:', error)
      alert('Fehler bei der Beleg-Erkennung: ' + error.message)
    } finally {
      setIsScanning(false)
    }
  }

  const handleCategoryChange = (e) => {
    const value = e.target.value
    if (value === '__new__') {
      setShowNewCategory(true)
    } else {
      setFormData({ ...formData, category: value })
    }
  }

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) return

    try {
      // Zufällige Farbe aus den Standard-Farben wählen
      const usedColors = categories.map(c => c.color)
      const availableColors = DEFAULT_COLORS.filter(c => !usedColors.includes(c))
      const color = availableColors.length > 0
        ? availableColors[0]
        : DEFAULT_COLORS[Math.floor(Math.random() * DEFAULT_COLORS.length)]

      const newCategory = await addCategory({
        name: newCategoryName.trim(),
        color
      })

      setFormData({ ...formData, category: newCategory.name })
      setNewCategoryName('')
      setShowNewCategory(false)
    } catch (error) {
      logger.error('Error creating category:', error)
      alert('Fehler beim Erstellen der Kategorie: ' + error.message)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Import-Banner */}
      {isImport && (
        <div className="flex items-start gap-2 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <Info className="text-blue-500 flex-shrink-0 mt-0.5" size={16} />
          <p className="text-sm text-blue-700 dark:text-blue-400">
            Daten aus E-Rechnung erkannt — bitte prüfen und Kategorie wählen.
          </p>
        </div>
      )}

      {/* Datum */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Datum <span className="text-danger">*</span>
        </label>
        <input
          type="date"
          value={formData.date}
          onChange={(e) => setFormData({ ...formData, date: e.target.value })}
          disabled={loading}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent disabled:opacity-50"
        />
        {errors.date && <p className="text-sm text-danger mt-1">{errors.date}</p>}
      </div>

      {/* Beschreibung */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Beschreibung <span className="text-danger">*</span>
        </label>
        <input
          type="text"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="z.B. SSS Prüfungsgebühr"
          maxLength={200}
          disabled={loading}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500 disabled:opacity-50"
        />
        {errors.description && <p className="text-sm text-danger mt-1">{errors.description}</p>}
      </div>

      {/* Kategorie */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Kategorie <span className="text-danger">*</span>
        </label>
        {showNewCategory ? (
          <div className="flex gap-2">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="Neue Kategorie..."
              autoFocus
              className="flex-1 px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault()
                  handleCreateCategory()
                } else if (e.key === 'Escape') {
                  setShowNewCategory(false)
                  setNewCategoryName('')
                }
              }}
            />
            <button
              type="button"
              onClick={handleCreateCategory}
              disabled={!newCategoryName.trim()}
              className="px-3 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50"
            >
              <Plus size={18} />
            </button>
            <button
              type="button"
              onClick={() => {
                setShowNewCategory(false)
                setNewCategoryName('')
              }}
              className="px-3 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              Abbrechen
            </button>
          </div>
        ) : (
          <select
            value={formData.category}
            onChange={handleCategoryChange}
            disabled={loading}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent disabled:opacity-50"
          >
            <option value="">Kategorie wählen...</option>
            {categories.map((category) => (
              <option key={category.id} value={category.name}>
                {category.name}
              </option>
            ))}
            <option value="__new__">+ Neue Kategorie...</option>
          </select>
        )}
        {errors.category && <p className="text-sm text-danger mt-1">{errors.category}</p>}
      </div>

      {/* Beleg-Nr. */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Beleg-Nr. <span className="text-danger">*</span>
        </label>
        <input
          type="text"
          value={formData.receipt_no}
          onChange={(e) => setFormData({ ...formData, receipt_no: e.target.value })}
          placeholder="z.B. R-001"
          disabled={loading}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500 disabled:opacity-50"
        />
        {errors.receipt_no && <p className="text-sm text-danger mt-1">{errors.receipt_no}</p>}
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          Wird automatisch generiert, kann aber angepasst werden
        </p>
      </div>

      {/* Betrag */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Betrag <span className="text-danger">*</span>
        </label>
        <CurrencyInput
          value={formData.amount}
          onChange={(value) => setFormData({ ...formData, amount: value })}
          disabled={loading}
        />
        {errors.amount && <p className="text-sm text-danger mt-1">{errors.amount}</p>}
      </div>

      {/* Beleg hochladen */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Beleg (optional)
        </label>
        <FileUpload
          onFileSelect={handleFileSelect}
          currentFile={uploadedFile || (initialData?.file_name ? { name: initialData.file_name } : null)}
          onRemove={handleFileRemove}
          onOCR={handleScanReceipt}
          isScanning={isScanning}
          disabled={loading}
        />
      </div>

      {/* Buttons */}
      <div className="flex gap-3 pt-4">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="flex-1 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
        >
          Abbrechen
        </button>
        <button
          type="submit"
          disabled={loading}
          className="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50"
        >
          {loading ? 'Speichert...' : (initialData?.id ? 'Aktualisieren' : 'Erstellen')}
        </button>
      </div>
    </form>
  )
}

export default ExpenseForm
