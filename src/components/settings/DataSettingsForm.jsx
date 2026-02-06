import { useApp } from '../../context/AppContext'
import { Database, Trash2, Download, Info } from 'lucide-react'
import { loadSampleData, clearAllData } from '../../utils/sampleData'
import { exportAllData } from '../../services/exportService'
import logger from '../../utils/logger'



const DataSettingsForm = () => {
    const { income, expenses } = useApp()
    const handleBackup = () => {
        try {
            const result = exportAllData(income, expenses, settings)
            alert(result.message)
        } catch (error) {
            logger.error('Backup error:', error)
            alert('Fehler beim Backup: ' + error.message)
        }
    }

    return (
<form className="space-y-6">
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Datensicherung</h3>

        <div className="space-y-4">
            <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                <div className="flex items-start gap-3">
                    <Info className="text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" size={20} />
                    <div className="text-sm">
                        <p className="font-medium text-blue-900 dark:text-blue-200 mb-1">
                            Automatische Backups durch Supabase
                        </p>
                        <p className="text-blue-700 dark:text-blue-300">
                            Ihre Daten werden täglich automatisch von Supabase gesichert.
                            Zusätzlich empfehlen wir regelmäßige manuelle Exports.
                        </p>
                    </div>
                </div>
            </div>

            <div className="flex items-start gap-3 p-4 border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 rounded-lg">
                <Download className="text-gray-600 dark:text-gray-400 flex-shrink-0 mt-0.5" size={20} />
                <div className="flex-1">
                    <h4 className="font-medium text-gray-900 dark:text-white mb-1">Manuelles Backup</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                        Lädt Einnahmen, Ausgaben und Einstellungen als CSV/JSON herunter.
                    </p>
                    <button
                        type="button"
                        onClick={handleBackup}
                        disabled={income.length === 0 && expenses.length === 0}
                        className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Backup erstellen
                    </button>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                        {income.length + expenses.length} Einträge werden gesichert
                    </p>
                </div>
            </div>
        </div>
    </div>

    {/* Datenverwaltung */}
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Datenverwaltung</h3>

        <div className="space-y-3">
            <div className="flex items-start gap-3 p-4 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg">
                <Database className="text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" size={20} />
                <div className="flex-1">
                    <h4 className="font-medium text-gray-900 dark:text-white mb-1">Beispieldaten laden</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                        Lädt Testdaten (3 Einnahmen, 7 Ausgaben) zum Ausprobieren der App.
                    </p>
                    <button
                        type="button"
                        onClick={loadSampleData}
                        className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors text-sm"
                    >
                        Beispieldaten laden
                    </button>
                </div>
            </div>

            <div className="flex items-start gap-3 p-4 bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg">
                <Trash2 className="text-red-600 dark:text-red-400 flex-shrink-0 mt-0.5" size={20} />
                <div className="flex-1">
                    <h4 className="font-medium text-gray-900 dark:text-white mb-1">Alle Daten löschen</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                        Löscht alle Einnahmen und Ausgaben unwiderruflich.
                    </p>
                    <button
                        type="button"
                        onClick={clearAllData}
                        className="px-4 py-2 bg-danger text-white rounded-lg hover:bg-red-600 transition-colors text-sm"
                    >
                        Alle Daten löschen
                    </button>
                </div>
            </div>
        </div>
    </div>
</form>
    )
}


export default DataSettingsForm