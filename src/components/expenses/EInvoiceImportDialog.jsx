import { useState, useCallback } from 'react'
import { Upload, FileText, AlertTriangle, Loader2, CheckCircle, X } from 'lucide-react'
import Modal from '../shared/Modal'
import { eInvoiceImportService } from '../../services/eInvoiceImportService'
import { formatCurrency } from '../../utils/formatCurrency'

const EInvoiceImportDialog = ({ isOpen, onClose, onImport, expenses }) => {
  const [state, setState] = useState('upload') // upload | loading | preview
  const [parsedData, setParsedData] = useState(null)
  const [importFile, setImportFile] = useState(null)
  const [error, setError] = useState(null)
  const [warnings, setWarnings] = useState([])
  const [isDragging, setIsDragging] = useState(false)

  const reset = () => {
    setState('upload')
    setParsedData(null)
    setImportFile(null)
    setError(null)
    setWarnings([])
    setIsDragging(false)
  }

  const handleClose = () => {
    reset()
    onClose()
  }

  const processFile = async (file) => {
    // Dateityp pruefen
    const ext = file.name.toLowerCase().split('.').pop()
    if (!['pdf', 'xml'].includes(ext)) {
      setError('Nur PDF- und XML-Dateien sind erlaubt')
      return
    }

    setState('loading')
    setError(null)
    setImportFile(file)

    const result = await eInvoiceImportService.parseEInvoice(file)

    if (result.success && result.data) {
      setParsedData(result.data)
      const newWarnings = [...(result.errors || [])]

      // Duplikat-Pruefung
      if (result.data.receipt_no && expenses?.length) {
        const duplicate = expenses.find(e => e.receipt_no === result.data.receipt_no)
        if (duplicate) {
          newWarnings.push(`Mögliches Duplikat: Beleg-Nr. "${result.data.receipt_no}" existiert bereits`)
        }
      }

      setWarnings(newWarnings)
      setState('preview')
    } else {
      setError(result.error || result.errors?.[0] || 'Unbekannter Fehler')
      setState('upload')
    }
  }

  const handleDragOver = useCallback((e) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setIsDragging(false)
    const file = e.dataTransfer.files[0]
    if (file) processFile(file)
  }, [expenses])

  const handleFileInput = (e) => {
    const file = e.target.files[0]
    if (file) processFile(file)
    e.target.value = ''
  }

  const handleImport = () => {
    if (!parsedData) return
    onImport({
      ...parsedData,
      _importedFile: importFile
    })
    reset()
  }

  const typeCodeLabel = (code) => {
    switch (code) {
      case '381': return 'Gutschrift'
      case '384': return 'Korrekturrechnung'
      default: return 'Rechnung'
    }
  }

  if (!isOpen) return null

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="E-Rechnung importieren" size="md">
      {/* Upload-Zustand */}
      {state === 'upload' && (
        <div className="space-y-4">
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
              isDragging
                ? 'border-primary bg-blue-50 dark:bg-blue-900/20'
                : 'border-gray-300 dark:border-gray-600 hover:border-primary'
            }`}
            onClick={() => document.getElementById('einvoice-file-input').click()}
          >
            <Upload className="mx-auto mb-3 text-gray-400 dark:text-gray-500" size={40} />
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
              ZUGFeRD-PDF oder XRechnung-XML hier ablegen
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              oder klicken zum Auswählen
            </p>
            <input
              id="einvoice-file-input"
              type="file"
              accept=".pdf,.xml"
              onChange={handleFileInput}
              className="hidden"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
              <AlertTriangle className="text-red-500 flex-shrink-0 mt-0.5" size={16} />
              <p className="text-sm text-red-700 dark:text-red-400">{error}</p>
            </div>
          )}
        </div>
      )}

      {/* Lade-Zustand */}
      {state === 'loading' && (
        <div className="flex flex-col items-center py-8">
          <Loader2 className="animate-spin text-primary mb-3" size={40} />
          <p className="text-sm text-gray-600 dark:text-gray-400">E-Rechnung wird analysiert...</p>
        </div>
      )}

      {/* Vorschau-Zustand */}
      {state === 'preview' && parsedData && (
        <div className="space-y-4">
          {/* Erkannte Daten */}
          <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 space-y-3">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle className="text-green-500" size={18} />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                {typeCodeLabel(parsedData.type_code)} erkannt
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-gray-500 dark:text-gray-400">Absender</span>
                <p className="font-medium text-gray-900 dark:text-gray-100">{parsedData.seller?.name || '—'}</p>
              </div>
              <div>
                <span className="text-gray-500 dark:text-gray-400">Rechnungs-Nr.</span>
                <p className="font-medium text-gray-900 dark:text-gray-100">{parsedData.receipt_no || '—'}</p>
              </div>
              <div>
                <span className="text-gray-500 dark:text-gray-400">Datum</span>
                <p className="font-medium text-gray-900 dark:text-gray-100">{parsedData.date || '—'}</p>
              </div>
              <div>
                <span className="text-gray-500 dark:text-gray-400">Bruttobetrag</span>
                <p className="font-medium text-gray-900 dark:text-gray-100">{formatCurrency(parsedData.amount)}</p>
              </div>
            </div>

            {/* Steuer-Details */}
            {parsedData.tax_amount > 0 && (
              <div className="border-t border-gray-200 dark:border-gray-700 pt-2 mt-2">
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-gray-500 dark:text-gray-400">Netto</span>
                    <p className="text-gray-700 dark:text-gray-300">{formatCurrency(parsedData.net_amount)}</p>
                  </div>
                  <div>
                    <span className="text-gray-500 dark:text-gray-400">MwSt</span>
                    <p className="text-gray-700 dark:text-gray-300">{formatCurrency(parsedData.tax_amount)}</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Positionen */}
          {parsedData.line_items?.length > 0 && (
            <div>
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Positionen ({parsedData.line_items.length})
              </h4>
              <div className="bg-gray-50 dark:bg-gray-900 rounded-lg overflow-hidden">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 dark:border-gray-700">
                      <th className="px-3 py-2 text-left text-xs text-gray-500 dark:text-gray-400">Beschreibung</th>
                      <th className="px-3 py-2 text-right text-xs text-gray-500 dark:text-gray-400">Menge</th>
                      <th className="px-3 py-2 text-right text-xs text-gray-500 dark:text-gray-400">Einzelpreis</th>
                      <th className="px-3 py-2 text-right text-xs text-gray-500 dark:text-gray-400">Gesamt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {parsedData.line_items.map((item, i) => (
                      <tr key={i}>
                        <td className="px-3 py-2 text-gray-900 dark:text-gray-100">{item.description || '—'}</td>
                        <td className="px-3 py-2 text-right text-gray-700 dark:text-gray-300">{item.quantity}</td>
                        <td className="px-3 py-2 text-right text-gray-700 dark:text-gray-300">{formatCurrency(item.unit_price)}</td>
                        <td className="px-3 py-2 text-right text-gray-700 dark:text-gray-300">{formatCurrency(item.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Warnungen */}
          {warnings.length > 0 && (
            <div className="space-y-2">
              {warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-2 p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                  <AlertTriangle className="text-yellow-500 flex-shrink-0 mt-0.5" size={16} />
                  <p className="text-sm text-yellow-700 dark:text-yellow-400">{w}</p>
                </div>
              ))}
            </div>
          )}

          {/* Buttons */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
            >
              Abbrechen
            </button>
            <button
              type="button"
              onClick={handleImport}
              className="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors"
            >
              Als Ausgabe übernehmen
            </button>
          </div>
        </div>
      )}
    </Modal>
  )
}

export default EInvoiceImportDialog
