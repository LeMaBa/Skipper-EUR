import { useNavigate } from 'react-router-dom'
import { Ship } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useApp } from '../../context/AppContext'

const MobileHeader = () => {
  const { user } = useAuth()
  const { settings } = useApp()
  const navigate = useNavigate()

  const getInitials = (email) => {
    if (!email) return '?'
    return email.charAt(0).toUpperCase()
  }

  return (
    <header className="md:hidden bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
      <div className="px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-primary text-white p-1.5 rounded-lg">
            <Ship size={20} />
          </div>
          <div>
            <h1 className="text-base font-bold text-gray-900 dark:text-white leading-tight">Skipper EÜR</h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">Geschäftsjahr {settings.year}</p>
          </div>
        </div>
        <button
          onClick={() => navigate('/settings')}
          className="w-9 h-9 rounded-full bg-primary text-white flex items-center justify-center font-semibold text-sm"
        >
          {getInitials(user?.email)}
        </button>
      </div>
    </header>
  )
}

export default MobileHeader
