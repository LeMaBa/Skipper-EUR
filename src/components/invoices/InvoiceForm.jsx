import { useState, useEffect } from 'react'
import { Save, X, Plus, Trash2 } from 'lucide-react'
import { customerService } from '../../services/customerService'
import { templateService } from '../../services/templateService'
import { formatCurrency } from '../../utils/formatCurrency'

const InvoiceForm = ({ initialData, onSubmit, onCancel }) => {
  const [customers, setCustomers] = useState([])
  const [templates, setTemplates] = useState([])
  const [formData, setFormData] = useState({
    customer_id: '',
    invoice_date: new Date().toISOString().split('T')[0],
    due_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    status: 'draft',
    tax_rate: 0,
    greeting: '',
    notes: '',
    terms: 'Zahlbar innerhalb von 14 Tagen ohne Abzug.',
    template_id: ''
  })
  const [items, setItems] = useState([
    { description: '', quantity: 1, unit_price: 0 }
  ])
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadCustomers()
    loadTemplates()
  }, [])

  useEffect(() => {
    if (initialData) {
      setFormData({
        customer_id: initialData.customer_id || '',
        invoice_date: initialData.invoice_date || new Date().toISOString().split('T')[0],
        due_date: initialData.due_date || '',
        status: initialData.status || 'draft',
        tax_rate: initialData.tax_rate || 0,
        greeting: initialData.greeting || '',
        notes: initialData.notes || '',
        terms: initialData.terms || 'Zahlbar innerhalb von 14 Tagen ohne Abzug.',
        template_id: initialData.template_id || ''
      })
      if (initialData.items && initialData.items.length > 0) {
        setItems(initialData.items.map(item => ({
          description: item.description,
          quantity: item.quantity,
          unit_price: item.unit_price
        })))
      }
    }
  }, [initialData])

  const loadCustomers = async () => {
    try {
      const data = await customerService.getAll()
      setCustomers(data)
    } catch (error) {
      console.error('Error loading customers:', error)
    }
  }

  const loadTemplates = async () => {
    try {
      const data = await templateService.getAll()
      setTemplates(data)
      // Wenn kein Template ausgewählt und ein Default existiert, dieses setzen
      if (!formData.template_id) {
        const defaultTemplate = data.find(t => t.is_default)
        if (defaultTemplate) {
          setFormData(prev => ({ ...prev, template_id: defaultTemplate.id }))
        }
      }
    } catch (error) {
      console.error('Error loading templates:', error)
    }
  }

  const addItem = () => {
    setItems([...items, { description: '', quantity: 1, unit_price: 0 }])
  }

  const removeItem = (index) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index))
    }
  }

  const updateItem = (index, field, value) => {
    const newItems = [...items]
    newItems[index][field] = value
    setItems(newItems)
  }

  const calculateSubtotal = () => {
    return items.reduce((sum, item) => {
      return sum + (parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0)
    }, 0)
  }

  const calculateTax = () => {
    return calculateSubtotal() * (parseFloat(formData.tax_rate) / 100)
  }

  const calculateTotal = () => {
    return calculateSubtotal() + calculateTax()
  }

  const validate = () => {
    const newErrors = {}

    if (!formData.customer_id) {
      newErrors.customer_id = 'Kunde ist erforderlich'
    }

    if (!formData.invoice_date) {
      newErrors.invoice_date = 'Rechnungsdatum ist erforderlich'
    }

    if (!formData.due_date) {
      newErrors.due_date = 'Fälligkeitsdatum ist erforderlich'
    }

    if (items.some(item => !item.description.trim())) {
      newErrors.items = 'Alle Positionen müssen eine Beschreibung haben'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return

    setLoading(true)
    try {
      const invoiceData = {
        ...formData,
        template_id: formData.template_id || null,
        subtotal: calculateSubtotal(),
        tax_amount: calculateTax(),
        total_amount: calculateTotal()
      }

      await onSubmit(invoiceData, items)
    } catch (error) {
      console.error('Error saving invoice:', error)
      alert('Fehler beim Speichern: ' + error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Kunde und Daten */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 space-y-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Rechnungsdetails</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Kunde */}
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Kunde <span className="text-danger">*</span>
            </label>
            <select
              value={formData.customer_id}
              onChange={(e) => setFormData({ ...formData, customer_id: e.target.value })}
              className={`w-full px-3 py-2 border ${
                errors.customer_id ? 'border-danger' : 'border-gray-300 dark:border-gray-600'
              } bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent`}
            >
              <option value="">Kunde auswählen...</option>
              {customers.map(customer => (
                <option key={customer.id} value={customer.id}>
                  {customer.name} {customer.company && `(${customer.company})`}
                </option>
              ))}
            </select>
            {errors.customer_id && <p className="text-xs text-danger mt-1">{errors.customer_id}</p>}
          </div>

          {/* Rechnungsdatum */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Rechnungsdatum <span className="text-danger">*</span>
            </label>
            <input
              type="date"
              value={formData.invoice_date}
              onChange={(e) => setFormData({ ...formData, invoice_date: e.target.value })}
              className={`w-full px-3 py-2 border ${
                errors.invoice_date ? 'border-danger' : 'border-gray-300 dark:border-gray-600'
              } bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent`}
            />
            {errors.invoice_date && <p className="text-xs text-danger mt-1">{errors.invoice_date}</p>}
          </div>

          {/* Fälligkeitsdatum */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Fälligkeitsdatum <span className="text-danger">*</span>
            </label>
            <input
              type="date"
              value={formData.due_date}
              onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
              className={`w-full px-3 py-2 border ${
                errors.due_date ? 'border-danger' : 'border-gray-300 dark:border-gray-600'
              } bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent`}
            />
            {errors.due_date && <p className="text-xs text-danger mt-1">{errors.due_date}</p>}
          </div>

          {/* Steuersatz */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Steuersatz (%)
            </label>
            <input
              type="number"
              value={formData.tax_rate === 0 ? '' : formData.tax_rate}
              onChange={(e) => {
                const value = e.target.value === '' ? 0 : parseFloat(e.target.value)
                setFormData({ ...formData, tax_rate: isNaN(value) ? 0 : value })
              }}
              onFocus={(e) => e.target.select()}
              min="0"
              max="100"
              step="1"
              placeholder="0"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              0% für Kleinunternehmer, 19% regulär
            </p>
          </div>

          {/* Template */}
          {templates.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                PDF-Template
              </label>
              <select
                value={formData.template_id}
                onChange={(e) => setFormData({ ...formData, template_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option value="">Standard-Template</option>
                {templates.map(template => (
                  <option key={template.id} value={template.id}>
                    {template.name} {template.is_default && '(Standard)'}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Positionen */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 space-y-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Positionen</h3>
          <button
            type="button"
            onClick={addItem}
            className="inline-flex items-center gap-2 px-3 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors text-sm"
          >
            <Plus size={16} />
            Position hinzufügen
          </button>
        </div>

        {errors.items && <p className="text-xs text-danger mb-2">{errors.items}</p>}

        {/* Spaltenüberschriften */}
        <div className="flex gap-3 items-center mb-2">
          <div className="flex-1">
            <label className="text-xs font-medium text-gray-600 dark:text-gray-400">Beschreibung</label>
          </div>
          <div className="w-24">
            <label className="text-xs font-medium text-gray-600 dark:text-gray-400">Menge</label>
          </div>
          <div className="w-32">
            <label className="text-xs font-medium text-gray-600 dark:text-gray-400">Preis/Einheit (€)</label>
          </div>
          <div className="w-32">
            <label className="text-xs font-medium text-gray-600 dark:text-gray-400 text-right">Gesamt</label>
          </div>
          <div className="w-[42px]">
            {/* Platz für Löschen-Button */}
          </div>
        </div>

        <div className="space-y-3">
          {items.map((item, index) => (
            <div key={index} className="flex gap-3 items-start">
              {/* Beschreibung */}
              <div className="flex-1">
                <input
                  type="text"
                  value={item.description}
                  onChange={(e) => updateItem(index, 'description', e.target.value)}
                  placeholder="z.B. Skippertraining 5 Tage"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                />
              </div>

              {/* Menge */}
              <div className="w-24">
                <input
                  type="number"
                  value={item.quantity === 0 ? '' : item.quantity}
                  onChange={(e) => {
                    const value = e.target.value === '' ? 0 : parseFloat(e.target.value)
                    updateItem(index, 'quantity', isNaN(value) ? 0 : value)
                  }}
                  onFocus={(e) => e.target.select()}
                  min="0"
                  step="0.01"
                  placeholder="1"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                />
              </div>

              {/* Einzelpreis */}
              <div className="w-32">
                <input
                  type="number"
                  value={item.unit_price === 0 ? '' : item.unit_price}
                  onChange={(e) => {
                    const value = e.target.value === '' ? 0 : parseFloat(e.target.value)
                    updateItem(index, 'unit_price', isNaN(value) ? 0 : value)
                  }}
                  onFocus={(e) => e.target.select()}
                  min="0"
                  step="0.01"
                  placeholder="0.00"
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                />
              </div>

              {/* Gesamtpreis */}
              <div className="w-32 px-3 py-2 bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg border border-gray-200 dark:border-gray-700 text-right font-medium">
                {formatCurrency((parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0))}
              </div>

              {/* Löschen */}
              <button
                type="button"
                onClick={() => removeItem(index)}
                disabled={items.length === 1}
                className="p-2 text-gray-600 dark:text-gray-400 hover:text-danger dark:hover:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                title="Position entfernen"
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>

        {/* Summen */}
        <div className="border-t border-gray-200 dark:border-gray-700 pt-4 mt-6">
          <div className="space-y-2 max-w-md ml-auto">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-400">Zwischensumme:</span>
              <span className="font-medium text-gray-900 dark:text-white">{formatCurrency(calculateSubtotal())}</span>
            </div>
            {formData.tax_rate > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">MwSt. ({formData.tax_rate}%):</span>
                <span className="font-medium text-gray-900 dark:text-white">{formatCurrency(calculateTax())}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold border-t border-gray-200 dark:border-gray-700 pt-2">
              <span className="text-gray-900 dark:text-white">Gesamtsumme:</span>
              <span className="text-primary dark:text-blue-400">{formatCurrency(calculateTotal())}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Notizen und Bedingungen */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 space-y-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Zusätzliche Informationen</h3>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Anschreiben (optional)
          </label>
          <textarea
            value={formData.greeting}
            onChange={(e) => setFormData({ ...formData, greeting: e.target.value })}
            rows={4}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
            placeholder="Sehr geehrter Herr Mustermann,&#10;&#10;vielen Dank für die erfolgreiche Zusammenarbeit. Anbei erhalten Sie unsere Rechnung..."
          />
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Individuelle Begrüßung für diese Rechnung. Falls leer, wird der Standardtext verwendet.
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Notizen
          </label>
          <textarea
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
            placeholder="Interne Notizen zur Rechnung..."
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
            Zahlungsbedingungen
          </label>
          <textarea
            value={formData.terms}
            onChange={(e) => setFormData({ ...formData, terms: e.target.value })}
            rows={2}
            className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
            placeholder="Z.B. Zahlbar innerhalb von 14 Tagen..."
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-3">
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Save size={18} />
          {loading ? 'Speichert...' : initialData ? 'Aktualisieren' : 'Rechnung erstellen'}
        </button>

        <button
          type="button"
          onClick={onCancel}
          className="inline-flex items-center gap-2 px-6 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
        >
          <X size={18} />
          Abbrechen
        </button>
      </div>
    </form>
  )
}

export default InvoiceForm
