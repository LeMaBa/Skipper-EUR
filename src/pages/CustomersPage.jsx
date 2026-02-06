import { useState, useEffect } from 'react'
import { Plus, Users } from 'lucide-react'
import { customerService } from '../services/customerService'
import CustomerList from '../components/customers/CustomerList'
import CustomerForm from '../components/customers/CustomerForm'
import Modal from '../components/shared/Modal'
import logger from '../utils/logger'

const CustomersPage = () => {
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState(null)

  useEffect(() => {
    loadCustomers()
  }, [])

  const loadCustomers = async () => {
    try {
      setLoading(true)
      const data = await customerService.getAll()
      setCustomers(data)
    } catch (error) {
      logger.error('Error loading customers:', error)
      alert('Fehler beim Laden der Kunden')
    } finally {
      setLoading(false)
    }
  }

  const handleCreate = () => {
    setEditingCustomer(null)
    setIsModalOpen(true)
  }

  const handleEdit = (customer) => {
    setEditingCustomer(customer)
    setIsModalOpen(true)
  }

  const handleSubmit = async (customerData) => {
    try {
      if (editingCustomer) {
        const updated = await customerService.update(editingCustomer.id, customerData)
        setCustomers(customers.map(c => c.id === editingCustomer.id ? updated : c))
      } else {
        const created = await customerService.create(customerData)
        setCustomers([created, ...customers])
      }
      setIsModalOpen(false)
      setEditingCustomer(null)
    } catch (error) {
      logger.error('Error saving customer:', error)
      throw error
    }
  }

  const handleDelete = async (id) => {
    try {
      await customerService.delete(id)
      setCustomers(customers.filter(c => c.id !== id))
    } catch (error) {
      logger.error('Error deleting customer:', error)
      alert('Fehler beim Löschen: ' + error.message)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Lädt Kunden...</p>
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
            <Users size={24} className="text-primary dark:text-blue-400" />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Kundenverwaltung</h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {customers.length} {customers.length === 1 ? 'Kunde' : 'Kunden'}
            </p>
          </div>
        </div>

        <button
          onClick={handleCreate}
          className="inline-flex items-center gap-2 p-2 md:px-4 md:py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors"
          title="Neuer Kunde"
        >
          <Plus size={20} />
          <span className="hidden md:inline">Neuer Kunde</span>
        </button>
      </div>

      {/* Liste */}
      <CustomerList
        customers={customers}
        onEdit={handleEdit}
        onDelete={handleDelete}
      />

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setEditingCustomer(null)
        }}
        title={editingCustomer ? 'Kunde bearbeiten' : 'Neuer Kunde'}
        size="lg"
      >
        <CustomerForm
          initialData={editingCustomer}
          onSubmit={handleSubmit}
          onCancel={() => {
            setIsModalOpen(false)
            setEditingCustomer(null)
          }}
        />
      </Modal>
    </div>
  )
}

export default CustomersPage
