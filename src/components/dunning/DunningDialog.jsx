import { useState, useEffect } from 'react'
import { AlertTriangle, Send, Loader2, CheckCircle, AlertCircle, Calendar, X } from 'lucide-react'
import Modal from '../shared/Modal'
import { dunningService } from '../../services/dunningService'
import { emailService } from '../../services/emailService'
import { pdfService } from '../../services/pdfService'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../context/AuthContext'
import { useApp } from '../../context/AppContext'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDate } from '../../utils/formatDate'
import logger from '../../utils/logger'

const stepColors = {
  completed: 'bg-green-500 text-white',
  current: 'bg-orange-500 text-white',
  pending: 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400'
}

const DunningDialog = ({ isOpen, onClose, invoice, onDunningComplete }) => {
  const { user } = useAuth()
  const { settings } = useApp()
  const [emailSettings, setEmailSettings] = useState(null)
  const [dunningState, setDunningState] = useState(null)
  const [levels, setLevels] = useState([])
  const [nextLevel, setNextLevel] = useState(null)
  const [newDeadline, setNewDeadline] = useState('')
  const [to, setTo] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const [success, setSuccess] = useState(false)
  const [serviceAvailable, setServiceAvailable] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (isOpen && invoice && user) {
      loadData()
    }
  }, [isOpen, invoice, user])

  const loadData = async () => {
    try {
      setLoading(true)
      setError(null)
      setSuccess(false)

      const [state, levelsData, available] = await Promise.all([
        dunningService.getInvoiceDunningState(invoice.id),
        dunningService.getLevels(),
        emailService.isAvailable()
      ])

      setDunningState(state)
      setLevels(levelsData)
      setServiceAvailable(available)

      // Naechste Stufe bestimmen
      const nextLevelNum = state.next_level
      if (nextLevelNum) {
        const levelConfig = levelsData.find(l => l.level === nextLevelNum)
        setNextLevel(levelConfig)

        // Default deadline berechnen
        const deadline = new Date()
        deadline.setDate(deadline.getDate() + (levelConfig?.payment_deadline_days || 7))
        setNewDeadline(deadline.toISOString().split('T')[0])
      }

      // Empfaenger vorbelegen
      if (invoice.customer?.email) {
        setTo(invoice.customer.email)
      }

      // Email-Settings laden
      const { data: emailData, error: emailError } = await supabase
        .from('email_settings')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (!emailError) {
        setEmailSettings(emailData)
      }
    } catch (err) {
      logger.error('Error loading dunning data:', err)
      setError('Daten konnten nicht geladen werden')
    } finally {
      setLoading(false)
    }
  }

  const getDaysOverdue = () => {
    if (!invoice?.due_date) return 0
    const dueDate = new Date(invoice.due_date)
    const today = new Date()
    return Math.max(0, Math.floor((today - dueDate) / (1000 * 60 * 60 * 24)))
  }

  const getPreviousFees = () => {
    if (!dunningState) return 0
    return parseFloat(dunningState.total_fees || 0)
  }

  const getCurrentFee = () => {
    if (!nextLevel) return 0
    return parseFloat(nextLevel.fee_amount || 0)
  }

  const getTotalWithFees = () => {
    const invoiceAmount = parseFloat(invoice?.total_amount || 0)
    return invoiceAmount + getPreviousFees() + getCurrentFee()
  }

  const handleSend = async () => {
    if (!nextLevel || !to) return

    try {
      setSending(true)
      setError(null)

      const currentFee = getCurrentFee()
      const previousFees = getPreviousFees()

      // Dunning-Daten fuer Email
      const dunningData = {
        level: nextLevel.level,
        label: nextLevel.label,
        fee_amount: currentFee,
        previous_fees: previousFees,
        new_deadline: newDeadline
      }

      // PDF generieren
      let pdfBuffer = null
      try {
        const pdfAvailable = await pdfService.isAvailable()
        if (pdfAvailable) {
          pdfBuffer = await pdfService.generatePdf(invoice, settings)
        }
      } catch (pdfErr) {
        logger.warn('PDF could not be generated:', pdfErr)
      }

      // Email senden
      const emailResult = await emailService.sendEmail({
        invoice,
        settings: {
          ...settings,
          smtp_host: emailSettings?.smtp_host,
          smtp_port: emailSettings?.smtp_port,
          smtp_secure: emailSettings?.smtp_secure,
          smtp_user: emailSettings?.smtp_user,
          smtp_password_encrypted: emailSettings?.smtp_password_encrypted,
          from_email: emailSettings?.from_email,
          from_name: emailSettings?.from_name,
          reply_to: emailSettings?.reply_to,
          default_cc: emailSettings?.default_cc,
          default_bcc: emailSettings?.default_bcc
        },
        userId: user.id,
        to,
        subject: `${nextLevel.label} - Rechnung {{invoice_number}}`,
        dunningData,
        attachPdf: !!pdfBuffer,
        pdfBuffer
      })

      // Email-Log-ID ermitteln (letzte Log-Entry fuer diese Rechnung)
      let emailLogId = null
      try {
        const logs = await emailService.getLogsForInvoice(invoice.id)
        if (logs && logs.length > 0) {
          emailLogId = logs[0].id
        }
      } catch (logErr) {
        logger.warn('Could not fetch email log ID:', logErr)
      }

      // Mahnung in DB erfassen
      await dunningService.recordDunning({
        invoiceId: invoice.id,
        level: nextLevel.level,
        feeAmount: currentFee,
        newDeadline: newDeadline,
        emailLogId,
        notes: null
      })

      setSuccess(true)
      setTimeout(() => {
        onClose()
        setSuccess(false)
        if (onDunningComplete) {
          onDunningComplete()
        }
      }, 2000)
    } catch (err) {
      logger.error('Error sending dunning:', err)
      setError(err.message || 'Mahnung konnte nicht versendet werden')
    } finally {
      setSending(false)
    }
  }

  const handleClose = () => {
    setError(null)
    setSuccess(false)
    onClose()
  }

  if (!invoice) return null

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Mahnung versenden" size="lg">
      <div className="space-y-4">
        {loading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="animate-spin text-primary" size={24} />
          </div>
        ) : (
          <>
            {/* Service / Settings Warnings */}
            {serviceAvailable === false && (
              <div className="bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="text-yellow-600 dark:text-yellow-400 flex-shrink-0" size={20} />
                  <p className="text-sm text-yellow-700 dark:text-yellow-300">
                    E-Mail-Service nicht verfuegbar
                  </p>
                </div>
              </div>
            )}

            {!emailSettings && serviceAvailable && (
              <div className="bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="text-yellow-600 dark:text-yellow-400 flex-shrink-0" size={20} />
                  <div>
                    <p className="text-sm font-medium text-yellow-900 dark:text-yellow-200">
                      E-Mail noch nicht konfiguriert
                    </p>
                    <p className="text-sm text-yellow-700 dark:text-yellow-300 mt-1">
                      Bitte konfigurieren Sie Ihre SMTP-Einstellungen unter Einstellungen &gt; E-Mail.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Success Message */}
            {success && (
              <div className="bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 rounded-lg p-4">
                <div className="flex items-center gap-3">
                  <CheckCircle className="text-green-600 dark:text-green-400" size={20} />
                  <p className="text-sm text-green-700 dark:text-green-300 font-medium">
                    Mahnung erfolgreich versendet!
                  </p>
                </div>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 rounded-lg p-4">
                <p className="text-sm text-red-700 dark:text-red-300">{error}</p>
              </div>
            )}

            {/* Invoice Header Info */}
            <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Rechnung:</span>
                  <span className="ml-2 font-medium text-gray-900 dark:text-white">{invoice.invoice_number}</span>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Kunde:</span>
                  <span className="ml-2 font-medium text-gray-900 dark:text-white">{invoice.customer?.name || 'Unbekannt'}</span>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Betrag:</span>
                  <span className="ml-2 font-medium text-gray-900 dark:text-white">{formatCurrency(invoice.total_amount)}</span>
                </div>
                <div>
                  <span className="text-gray-500 dark:text-gray-400">Ueberfaellig:</span>
                  <span className="ml-2 font-bold text-red-600 dark:text-red-400">{getDaysOverdue()} Tage</span>
                </div>
              </div>
            </div>

            {/* Step Indicator */}
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3].map((step) => {
                const currentLevel = dunningState?.current_level || 0
                const nextLevelNum = dunningState?.next_level
                let status = 'pending'
                if (step <= currentLevel) status = 'completed'
                else if (step === nextLevelNum) status = 'current'

                const levelData = levels.find(l => l.level === step)

                return (
                  <div key={step} className="flex items-center">
                    {step > 1 && (
                      <div className={`w-8 h-0.5 ${step <= currentLevel ? 'bg-green-500' : 'bg-gray-200 dark:bg-gray-700'}`} />
                    )}
                    <div className="flex flex-col items-center">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${stepColors[status]}`}>
                        {step <= currentLevel ? (
                          <CheckCircle size={16} />
                        ) : (
                          step
                        )}
                      </div>
                      <span className="text-xs text-gray-500 dark:text-gray-400 mt-1 text-center max-w-[80px]">
                        {levelData?.label || `Stufe ${step}`}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>

            {dunningState?.is_fully_dunned ? (
              <div className="bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg p-6 text-center">
                <AlertTriangle className="mx-auto text-gray-400 mb-2" size={32} />
                <p className="text-gray-600 dark:text-gray-400 font-medium">
                  Alle Mahnstufen wurden durchlaufen
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                  Gesamte Mahngebuehren: {formatCurrency(dunningState.total_fees)}
                </p>
              </div>
            ) : nextLevel && (
              <>
                {/* Fee Breakdown */}
                <div className="bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-orange-900 dark:text-orange-200 mb-3">
                    Forderungsaufstellung
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-600 dark:text-gray-400">Rechnungsbetrag:</span>
                      <span className="text-gray-900 dark:text-white">{formatCurrency(invoice.total_amount)}</span>
                    </div>
                    {getPreviousFees() > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-600 dark:text-gray-400">Bisherige Mahngebuehren:</span>
                        <span className="text-gray-900 dark:text-white">{formatCurrency(getPreviousFees())}</span>
                      </div>
                    )}
                    {getCurrentFee() > 0 && (
                      <div className="flex justify-between">
                        <span className="text-gray-600 dark:text-gray-400">Mahngebuehr ({nextLevel.label}):</span>
                        <span className="text-orange-600 dark:text-orange-400 font-medium">+ {formatCurrency(getCurrentFee())}</span>
                      </div>
                    )}
                    <div className="flex justify-between pt-2 border-t border-orange-200 dark:border-orange-700">
                      <span className="font-bold text-gray-900 dark:text-white">Gesamtforderung:</span>
                      <span className="font-bold text-orange-700 dark:text-orange-300 text-lg">{formatCurrency(getTotalWithFees())}</span>
                    </div>
                  </div>
                </div>

                {/* New Deadline */}
                <div>
                  <label className="flex items-center gap-1 text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    <Calendar size={14} />
                    Neue Zahlungsfrist
                  </label>
                  <input
                    type="date"
                    value={newDeadline}
                    onChange={(e) => setNewDeadline(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                  />
                </div>

                {/* Recipient */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Empfaenger <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                    placeholder="kunde@example.com"
                    required
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                  />
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
                  <button
                    type="button"
                    onClick={handleClose}
                    className="px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                  >
                    Abbrechen
                  </button>

                  <button
                    type="button"
                    onClick={handleSend}
                    disabled={sending || !to || !emailSettings || serviceAvailable === false}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors disabled:opacity-50"
                  >
                    {sending ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />}
                    Mahnung senden
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </Modal>
  )
}

export default DunningDialog
