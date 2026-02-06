import { useState } from 'react'
import { Download, FileSpreadsheet, FileText } from 'lucide-react'
import { useApp } from '../../context/AppContext'
import { exportToCSV, exportToExcel, exportToPDF } from '../../services/exportService'
import { statsService } from '../../services/statsService'
import logger from '../../utils/logger'

const ExportOptions = () => {
  const { income, expenses, settings } = useApp()
  const [loadingPDF, setLoadingPDF] = useState(false)

  const handleCSVExport = () => {
    exportToCSV(income, expenses, settings)
  }

  const handleExcelExport = async () => {
    await exportToExcel(income, expenses, settings)
  }

  const handlePDFExport = async () => {
    setLoadingPDF(true)
    try {
      const stats = await statsService.getSummary(settings.year)
      await exportToPDF(income, expenses, settings, stats)
    } catch (error) {
      logger.error('PDF Export Error:', error)
      alert('Fehler beim PDF-Export: ' + error.message)
    } finally {
      setLoadingPDF(false)
    }
  }

  const totalIncome = income.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0)
  const totalExpenses = expenses.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0)

  return (
    <div className="space-y-6">
      {/* Vorschau */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Export-Vorschau</h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Einnahmen</p>
            <p className="text-xl font-bold text-success">
              {income.length} {income.length === 1 ? 'Buchung' : 'Buchungen'}
            </p>
          </div>
          <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Ausgaben</p>
            <p className="text-xl font-bold text-danger">
              {expenses.length} {expenses.length === 1 ? 'Buchung' : 'Buchungen'}
            </p>
          </div>
          <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">Zeitraum</p>
            <p className="text-xl font-bold text-gray-900 dark:text-white">{settings.year}</p>
          </div>
        </div>

        <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
          <p className="text-sm text-blue-900 dark:text-blue-300">
            Der Export enthält alle Einnahmen und Ausgaben des Jahres {settings.year}.
          </p>
        </div>
      </div>

      {/* Export-Optionen */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Format wählen</h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* CSV Export */}
          <button
            onClick={handleCSVExport}
            disabled={income.length === 0 && expenses.length === 0}
            className="flex items-start gap-4 p-5 border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 rounded-lg hover:border-primary hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all text-left disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="flex-shrink-0 p-3 bg-green-100 dark:bg-green-900/30 rounded-lg">
              <FileText className="text-green-600 dark:text-green-400" size={24} />
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-gray-900 dark:text-white mb-1">CSV-Export</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                Einfache Tabellendatei, kompatibel mit Excel und Google Sheets.
              </p>
              <div className="inline-flex items-center gap-1 text-sm text-primary dark:text-blue-400 font-medium">
                <Download size={16} />
                Als CSV herunterladen
              </div>
            </div>
          </button>

          {/* Excel Export */}
          <button
            onClick={handleExcelExport}
            disabled={income.length === 0 && expenses.length === 0}
            className="flex items-start gap-4 p-5 border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 rounded-lg hover:border-primary hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all text-left disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="flex-shrink-0 p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
              <FileSpreadsheet className="text-blue-600 dark:text-blue-400" size={24} />
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-gray-900 dark:text-white mb-1">Excel-Export</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                Formatierte Excel-Datei (.xlsx) mit mehreren Tabellenblättern.
              </p>
              <div className="inline-flex items-center gap-1 text-sm text-primary dark:text-blue-400 font-medium">
                <Download size={16} />
                Als Excel herunterladen
              </div>
            </div>
          </button>

          {/* PDF Export */}
          <button
            onClick={handlePDFExport}
            disabled={income.length === 0 && expenses.length === 0 || loadingPDF}
            className="flex items-start gap-4 p-5 border-2 border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 rounded-lg hover:border-primary hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-all text-left disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="flex-shrink-0 p-3 bg-red-100 dark:bg-red-900/30 rounded-lg">
              <FileText className="text-red-600 dark:text-red-400" size={24} />
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-gray-900 dark:text-white mb-1">PDF-Export</h4>
              <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                Professionelle EÜR als PDF-Dokument, druckfertig.
              </p>
              <div className="inline-flex items-center gap-1 text-sm text-primary dark:text-blue-400 font-medium">
                <Download size={16} />
                {loadingPDF ? 'Erstellt...' : 'Als PDF herunterladen'}
              </div>
            </div>
          </button>
        </div>

        {income.length === 0 && expenses.length === 0 && (
          <div className="mt-4 p-4 bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800 rounded-lg">
            <p className="text-sm text-yellow-900 dark:text-yellow-300">
              Es sind keine Daten zum Exportieren vorhanden. Füge zuerst Einnahmen oder Ausgaben hinzu.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default ExportOptions
