import { useState, useEffect } from 'react'
import { AlertTriangle } from 'lucide-react'
import { dunningService } from '../../services/dunningService'
import logger from '../../utils/logger'

const DunningButton = ({ invoice, onClick }) => {
  const [dunningState, setDunningState] = useState(null)

  useEffect(() => {
    if (invoice?.id && invoice.status === 'overdue') {
      loadDunningState()
    }
  }, [invoice?.id, invoice?.status])

  const loadDunningState = async () => {
    try {
      const state = await dunningService.getInvoiceDunningState(invoice.id)
      setDunningState(state)
    } catch (err) {
      logger.error('Error loading dunning state:', err)
    }
  }

  if (invoice.status !== 'overdue') return null

  const currentLevel = dunningState?.current_level || 0
  const isFullyDunned = dunningState?.is_fully_dunned || false

  return (
    <button
      onClick={() => onClick(invoice)}
      disabled={isFullyDunned}
      className={`relative p-2 rounded transition-colors ${
        isFullyDunned
          ? 'text-gray-400 dark:text-gray-600 cursor-not-allowed'
          : 'text-orange-500 dark:text-orange-400 hover:text-orange-600 dark:hover:text-orange-300 hover:bg-gray-100 dark:hover:bg-gray-700'
      }`}
      title={isFullyDunned ? 'Alle Mahnstufen durchlaufen' : 'Mahnen'}
    >
      <AlertTriangle size={18} />
      {currentLevel > 0 && (
        <span className="absolute -top-1 -right-1 text-[10px] font-bold bg-orange-500 text-white rounded-full w-4 h-4 flex items-center justify-center">
          {currentLevel}
        </span>
      )}
    </button>
  )
}

export default DunningButton
