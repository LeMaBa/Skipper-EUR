import { useState, useEffect } from 'react';
import DOMPurify from 'dompurify';
import { Mail, Send, Paperclip, Eye, Loader2, AlertCircle, CheckCircle, X } from 'lucide-react';
import Modal from '../shared/Modal';
import { emailService } from '../../services/emailService';
import { pdfService } from '../../services/pdfService';
import { supabase } from '../../lib/supabaseClient';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import logger from '../../utils/logger';

const SendEmailDialog = ({ isOpen, onClose, invoice }) => {
  const { user } = useAuth();
  const { settings } = useApp();
  const [emailSettings, setEmailSettings] = useState(null);
  const [formData, setFormData] = useState({
    to: '',
    cc: '',
    subject: 'Rechnung {{invoice_number}}',
    body: '',
    attachPdf: true,
  });
  const [sending, setSending] = useState(false);
  const [previewing, setPreviewing] = useState(false);
  const [preview, setPreview] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [serviceAvailable, setServiceAvailable] = useState(null);

  useEffect(() => {
    if (isOpen && user) {
      loadEmailSettings();
      checkServiceHealth();
      // Pre-fill recipient from customer
      if (invoice?.customer?.email) {
        setFormData((prev) => ({ ...prev, to: invoice.customer.email }));
      }
    }
  }, [isOpen, user, invoice]);

  const checkServiceHealth = async () => {
    const available = await emailService.isAvailable();
    setServiceAvailable(available);
  };

  const loadEmailSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('email_settings')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      setEmailSettings(data);
    } catch (err) {
      logger.error('Error loading email settings:', err);
      setError('E-Mail-Einstellungen konnten nicht geladen werden');
    }
  };

  const handlePreview = async () => {
    try {
      setPreviewing(true);
      setError(null);

      const previewResult = await emailService.generatePreview({
        invoice,
        settings,
        subject: formData.subject,
        body: formData.body || undefined,
        templateName: formData.body ? undefined : 'default',
      });

      setPreview(previewResult);
    } catch (err) {
      setError(err.message || 'Vorschau konnte nicht generiert werden');
    } finally {
      setPreviewing(false);
    }
  };

  const handleSend = async () => {
    if (!emailSettings) {
      setError('Bitte konfigurieren Sie zuerst Ihre E-Mail-Einstellungen');
      return;
    }

    try {
      setSending(true);
      setError(null);

      // PDF generieren wenn gewünscht
      let pdfBuffer = null;
      if (formData.attachPdf) {
        const pdfAvailable = await pdfService.isAvailable();
        if (pdfAvailable) {
          const pdfBlob = await pdfService.generatePdf(invoice, settings);
          pdfBuffer = pdfBlob;
        } else {
          setError('PDF-Service nicht verfügbar. E-Mail wird ohne Anhang gesendet.');
        }
      }

      // E-Mail senden
      await emailService.sendEmail({
        invoice,
        settings: {
          ...settings,
          smtp_host: emailSettings.smtp_host,
          smtp_port: emailSettings.smtp_port,
          smtp_secure: emailSettings.smtp_secure,
          smtp_user: emailSettings.smtp_user,
          smtp_password_encrypted: emailSettings.smtp_password_encrypted,
          from_email: emailSettings.from_email,
          from_name: emailSettings.from_name,
          reply_to: emailSettings.reply_to,
          default_cc: emailSettings.default_cc,
          default_bcc: emailSettings.default_bcc,
        },
        userId: user.id,
        to: formData.to,
        cc: formData.cc
          ? formData.cc
              .split(',')
              .map((e) => e.trim())
              .filter(Boolean)
          : [],
        subject: formData.subject,
        body: formData.body || undefined,
        attachPdf: formData.attachPdf,
        pdfBuffer,
      });

      setSuccess(true);
      setTimeout(() => {
        onClose();
        setSuccess(false);
        setFormData({
          to: '',
          cc: '',
          subject: 'Rechnung {{invoice_number}}',
          body: '',
          attachPdf: true,
        });
        setPreview(null);
      }, 2000);
    } catch (err) {
      setError(err.message || 'E-Mail konnte nicht gesendet werden');
    } finally {
      setSending(false);
    }
  };

  const handleClose = () => {
    setPreview(null);
    setError(null);
    setSuccess(false);
    onClose();
  };

  if (!invoice) return null;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="E-Mail senden" size="lg">
      <div className="space-y-4">
        {/* Service Check */}
        {serviceAvailable === false && (
          <div className="bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertCircle
                className="text-yellow-600 dark:text-yellow-400 flex-shrink-0"
                size={20}
              />
              <p className="text-sm text-yellow-700 dark:text-yellow-300">
                E-Mail-Service nicht verfügbar
              </p>
            </div>
          </div>
        )}

        {/* No Email Settings Warning */}
        {!emailSettings && serviceAvailable && (
          <div className="bg-yellow-50 dark:bg-yellow-900/30 border border-yellow-200 dark:border-yellow-800 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertCircle
                className="text-yellow-600 dark:text-yellow-400 flex-shrink-0"
                size={20}
              />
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
                E-Mail erfolgreich gesendet!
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

        {/* Invoice Info */}
        <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4">
          <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
            <Mail size={16} />
            <span>Rechnung:</span>
            <span className="font-medium text-gray-900 dark:text-white">
              {invoice.invoice_number}
            </span>
            {invoice.customer?.company && (
              <>
                <span>-</span>
                <span>{invoice.customer.company}</span>
              </>
            )}
          </div>
        </div>

        {/* Form */}
        <div className="space-y-4">
          {/* To */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Empfänger <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              value={formData.to}
              onChange={(e) => setFormData({ ...formData, to: e.target.value })}
              placeholder="kunde@example.com"
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
          </div>

          {/* CC */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              CC (optional)
            </label>
            <input
              type="text"
              value={formData.cc}
              onChange={(e) => setFormData({ ...formData, cc: e.target.value })}
              placeholder="kopie@example.com, weitere@example.com"
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Mehrere Adressen mit Komma trennen
            </p>
          </div>

          {/* Subject */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Betreff <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              placeholder="Rechnung {{invoice_number}}"
              required
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
            />
            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
              Verfügbar: {'{{invoice_number}}'}, {'{{customer_name}}'}, {'{{total_amount}}'}
            </p>
          </div>

          {/* Body */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Nachricht (optional)
            </label>
            <textarea
              value={formData.body}
              onChange={(e) => setFormData({ ...formData, body: e.target.value })}
              placeholder="Leer lassen für Standard-Template..."
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent resize-none"
            />
          </div>

          {/* Attach PDF */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="attachPdf"
              checked={formData.attachPdf}
              onChange={(e) => setFormData({ ...formData, attachPdf: e.target.checked })}
              className="rounded border-gray-300 dark:border-gray-600 text-primary focus:ring-primary"
            />
            <label
              htmlFor="attachPdf"
              className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer"
            >
              <Paperclip size={16} />
              Rechnung als PDF anhängen
            </label>
          </div>
        </div>

        {/* Preview */}
        {preview && (
          <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
            <div className="bg-gray-50 dark:bg-gray-900 px-4 py-2 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Vorschau</span>
              <button
                onClick={() => setPreview(null)}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-4">
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                <strong>Betreff:</strong> {preview.subject}
              </div>
              <div
                className="prose prose-sm dark:prose-invert max-w-none"
                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(preview.body) }}
              />
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-700">
          <button
            type="button"
            onClick={handlePreview}
            disabled={previewing || !formData.to}
            className="inline-flex items-center gap-2 px-4 py-2 text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
          >
            {previewing ? <Loader2 className="animate-spin" size={16} /> : <Eye size={16} />}
            Vorschau
          </button>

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
            disabled={sending || !formData.to || !emailSettings || serviceAvailable === false}
            className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50"
          >
            {sending ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />}
            Senden
          </button>
        </div>
      </div>
    </Modal>
  );
};

export default SendEmailDialog;
