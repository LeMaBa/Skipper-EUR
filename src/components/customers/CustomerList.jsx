import { useState } from 'react'
import { Search, Edit, Trash2, Mail, Phone, Building2, FileText } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import ConfirmDialog from '../shared/ConfirmDialog'

const CustomerList = ({ customers, onEdit, onDelete }) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false)
  const [customerToDelete, setCustomerToDelete] = useState(null)
  const navigate = useNavigate()

  const filteredCustomers = customers.filter(customer => {
    const query = searchQuery.toLowerCase()
    return (
      customer.name?.toLowerCase().includes(query) ||
      customer.company?.toLowerCase().includes(query) ||
      customer.email?.toLowerCase().includes(query) ||
      customer.city?.toLowerCase().includes(query)
    )
  })

  const handleDeleteClick = (customer) => {
    setCustomerToDelete(customer)
    setConfirmDialogOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (customerToDelete) {
      await onDelete(customerToDelete.id)
      setCustomerToDelete(null)
    }
  }

  if (customers.length === 0) {
    return (
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-12 text-center">
        <Building2 size={48} className="text-gray-400 dark:text-gray-500 mx-auto mb-4" />
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
          Noch keine Kunden
        </h3>
        <p className="text-gray-600 dark:text-gray-400 mb-6">
          Erstellen Sie Ihren ersten Kunden um Rechnungen zu erstellen
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Suche */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 dark:text-gray-500" size={20} />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Kunden suchen..."
          className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
        />
      </div>

      {/* Liste */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCustomers.map((customer) => (
          <div
            key={customer.id}
            className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-5 hover:shadow-md transition-shadow"
          >
            {/* Header */}
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                    {customer.name}
                  </h3>
                  {customer.customer_number && (
                    <span className="text-xs px-2 py-0.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 rounded font-medium">
                      {customer.customer_number}
                    </span>
                  )}
                </div>
                {customer.company && (
                  <p className="text-sm text-gray-600 dark:text-gray-400 flex items-center gap-1">
                    <Building2 size={14} />
                    {customer.company}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => onEdit(customer)}
                  className="p-2 text-gray-600 dark:text-gray-400 hover:text-primary dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                  title="Bearbeiten"
                >
                  <Edit size={18} />
                </button>
                <button
                  onClick={() => handleDeleteClick(customer)}
                  className="p-2 text-gray-600 dark:text-gray-400 hover:text-danger dark:hover:text-red-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                  title="Löschen"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>

            {/* Kontaktdaten */}
            <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400 mb-4">
              {customer.email && (
                <div className="flex items-center gap-2">
                  <Mail size={14} className="text-gray-400 dark:text-gray-500" />
                  <a href={`mailto:${customer.email}`} className="hover:text-primary dark:hover:text-blue-400">
                    {customer.email}
                  </a>
                </div>
              )}
              {customer.phone && (
                <div className="flex items-center gap-2">
                  <Phone size={14} className="text-gray-400 dark:text-gray-500" />
                  <a href={`tel:${customer.phone}`} className="hover:text-primary dark:hover:text-blue-400">
                    {customer.phone}
                  </a>
                </div>
              )}
              {customer.city && (
                <div className="text-sm text-gray-500 dark:text-gray-500">
                  {customer.postal_code && `${customer.postal_code} `}
                  {customer.city}
                </div>
              )}
            </div>

            {/* Actions */}
            <button
              onClick={() => navigate(`/invoices?customer=${customer.id}`)}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-primary/10 dark:bg-primary/20 text-primary dark:text-blue-400 rounded-lg hover:bg-primary/20 dark:hover:bg-primary/30 transition-colors text-sm font-medium"
            >
              <FileText size={16} />
              Rechnungen anzeigen
            </button>
          </div>
        ))}
      </div>

      {/* Keine Ergebnisse */}
      {filteredCustomers.length === 0 && searchQuery && (
        <div className="text-center py-12">
          <p className="text-gray-600 dark:text-gray-400">
            Keine Kunden gefunden für "{searchQuery}"
          </p>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={confirmDialogOpen}
        onConfirm={handleDeleteConfirm}
        onCancel={() => {
          setConfirmDialogOpen(false)
          setCustomerToDelete(null)
        }}
        title="Kunde löschen?"
        message={customerToDelete ? `Möchten Sie den Kunden "${customerToDelete.name}" wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.` : ''}
        confirmText="Löschen"
        confirmColor="red"
      />
    </div>
  )
}

export default CustomerList
