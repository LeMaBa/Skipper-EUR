import { useState } from 'react'
import { Upload, X, FileText, AlertCircle } from 'lucide-react'
import Modal from '../shared/Modal'
import logger from '../../utils/logger'

const PaymentProofDialog = ({ isOpen, onClose, onSubmit, invoiceNumber }) => {
  const [file, setFile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const [uploading, setUploading] = useState(false)

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0]
    if (!selectedFile) return

    // Validierung
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/heic', 'application/pdf']
    if (!validTypes.includes(selectedFile.type)) {
      alert('Bitte wähle ein Bild (JPG, PNG, HEIC) oder PDF')
      return
    }

    const maxSize = 10 * 1024 * 1024 // 10 MB
    if (selectedFile.size > maxSize) {
      alert('Datei ist zu groß. Maximum: 10 MB')
      return
    }

    setFile(selectedFile)

    // Preview erstellen
    if (selectedFile.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onload = (e) => setPreviewUrl(e.target.result)
      reader.readAsDataURL(selectedFile)
    } else {
      setPreviewUrl(null) // Kein Preview für PDFs
    }
  }

  const handleRemoveFile = () => {
    setFile(null)
    setPreviewUrl(null)
  }

  const handleSubmitWithProof = async () => {
    if (!file) {
      alert('Bitte wähle zuerst eine Datei')
      return
    }

    setUploading(true)
    try {
      await onSubmit(file)
      handleClose()
    } catch (error) {
      logger.error('Error uploading proof:', error)
      alert('Fehler beim Hochladen: ' + error.message)
    } finally {
      setUploading(false)
    }
  }

  const handleSubmitLater = () => {
    onSubmit(null) // Ohne Datei
    handleClose()
  }

  const handleClose = () => {
    setFile(null)
    setPreviewUrl(null)
    setUploading(false)
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Zahlungsnachweis hochladen"
      size="md"
    >
      <div className="space-y-4">
        {/* Info */}
        <div className="flex items-start gap-3 p-4 bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800 rounded-lg">
          <AlertCircle className="text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" size={20} />
          <div className="text-sm">
            <p className="font-medium text-blue-900 dark:text-blue-300 mb-1">
              Zahlungsnachweis für Rechnung {invoiceNumber}
            </p>
            <p className="text-blue-700 dark:text-blue-400">
              Für eine vollständige Buchhaltung solltest du einen Kontoauszug oder Zahlungsbeleg hochladen.
              Du kannst dies auch später im Einnahmen-Tab nachholen.
            </p>
          </div>
        </div>

        {/* File Upload */}
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            Kontoauszug / Zahlungsbeleg
          </label>

          {!file ? (
            <div className="border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg p-6 text-center hover:border-primary dark:hover:border-blue-500 transition-colors cursor-pointer">
              <input
                type="file"
                onChange={handleFileChange}
                accept="image/jpeg,image/jpg,image/png,image/heic,application/pdf"
                className="hidden"
                id="payment-proof-upload"
              />
              <label
                htmlFor="payment-proof-upload"
                className="cursor-pointer flex flex-col items-center"
              >
                <Upload className="text-gray-400 dark:text-gray-500 mb-2" size={32} />
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-1">
                  Klicke zum Hochladen oder ziehe eine Datei hierher
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-500">
                  JPG, PNG, HEIC oder PDF (max. 10 MB)
                </p>
              </label>
            </div>
          ) : (
            <div className="border border-gray-300 dark:border-gray-600 rounded-lg p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <FileText className="text-primary dark:text-blue-400" size={20} />
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
                      {file.name}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleRemoveFile}
                  className="text-gray-400 hover:text-danger transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Preview */}
              {previewUrl && (
                <div className="mt-3">
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className="max-h-48 rounded border border-gray-200 dark:border-gray-700"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={handleSubmitLater}
            disabled={uploading}
            className="px-4 py-2 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors disabled:opacity-50"
          >
            Später nachreichen
          </button>
          <button
            onClick={handleSubmitWithProof}
            disabled={!file || uploading}
            className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {uploading ? 'Lädt hoch...' : 'Beleg hochladen & Fortfahren'}
          </button>
        </div>
      </div>
    </Modal>
  )
}

export default PaymentProofDialog
