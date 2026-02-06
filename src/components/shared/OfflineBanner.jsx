import { useState, useEffect, useCallback } from 'react'
import { WifiOff, RefreshCw, CloudUpload } from 'lucide-react'
import offlineQueue from '../../services/offlineQueue'

const OfflineBanner = () => {
  const [isOffline, setIsOffline] = useState(!navigator.onLine)
  const [queueCount, setQueueCount] = useState(offlineQueue.getCount())
  const [syncing, setSyncing] = useState(false)

  useEffect(() => {
    const handleOnline = () => setIsOffline(false)
    const handleOffline = () => setIsOffline(true)
    const handleQueueUpdate = (e) => setQueueCount(e.detail.count)

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    window.addEventListener('offlineQueueUpdate', handleQueueUpdate)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      window.removeEventListener('offlineQueueUpdate', handleQueueUpdate)
    }
  }, [])

  const handleSync = useCallback(async () => {
    if (syncing || isOffline) return
    setSyncing(true)
    try {
      const result = await offlineQueue.processQueue({})
      if (result.processed > 0) {
        setQueueCount(offlineQueue.getCount())
      }
    } finally {
      setSyncing(false)
    }
  }, [syncing, isOffline])

  // Show nothing if online and no queued items
  if (!isOffline && queueCount === 0) return null

  return (
    <div className={`fixed bottom-16 md:bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-80 ${isOffline ? 'bg-yellow-500' : 'bg-blue-500'} text-white px-4 py-3 rounded-lg shadow-lg z-50`}>
      <div className="flex items-center gap-3">
        {isOffline ? <WifiOff size={20} /> : <CloudUpload size={20} />}
        <div className="flex-1">
          <span className="text-sm font-medium">
            {isOffline ? 'Keine Internetverbindung' : 'Wieder online'}
          </span>
          {queueCount > 0 && (
            <p className="text-xs opacity-90">
              {queueCount} Upload{queueCount !== 1 ? 's' : ''} ausstehend
            </p>
          )}
        </div>
        {queueCount > 0 && !isOffline && (
          <button
            onClick={handleSync}
            disabled={syncing}
            className="flex items-center gap-1 px-3 py-1.5 bg-white/20 rounded-lg text-xs font-medium hover:bg-white/30 transition-colors disabled:opacity-50"
          >
            <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
            {syncing ? 'Sync...' : 'Sync'}
          </button>
        )}
      </div>
    </div>
  )
}

export default OfflineBanner
