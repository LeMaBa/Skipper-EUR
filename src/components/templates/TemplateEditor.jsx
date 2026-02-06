import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X, Save, Eye, EyeOff } from 'lucide-react';
import { templateService } from '../../services/templateService';
import { settingsService } from '../../services/settingsService';
import TemplateStylePanel from './TemplateStylePanel';
import TemplatePreview from './TemplatePreview';
import LogoUploader from './LogoUploader';
import logger from '../../utils/logger';

const TemplateEditor = ({ template, onClose, onSave }) => {
  const [name, setName] = useState(template?.name || 'Neues Template');
  const [styleSettings, setStyleSettings] = useState(template?.style_settings || {});
  const [logoPath, setLogoPath] = useState(template?.logo_path || null);
  const [showPreview, setShowPreview] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [settings, setSettings] = useState({});

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const data = await settingsService.get();
      setSettings(data);
    } catch (err) {
      logger.error('Failed to load settings:', err);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError(null);

      if (template.id) {
        // Bestehendes Template aktualisieren
        await templateService.update(template.id, {
          name,
          html_content: '',
          style_settings: styleSettings,
          logo_path: logoPath
        });
      } else {
        // Neues Template erstellen
        await templateService.create({
          name,
          html_content: '',
          style_settings: styleSettings,
          logo_path: logoPath
        });
      }

      onSave?.();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (file) => {
    try {
      const result = await templateService.uploadLogo(file);
      setLogoPath(result.path);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleLogoRemove = async () => {
    try {
      if (logoPath) {
        await templateService.deleteLogo(logoPath);
      }
      setLogoPath(null);
    } catch (err) {
      setError(err.message);
    }
  };

  // Sample Invoice für Preview
  const sampleInvoice = {
    invoice_number: 'RE-2024-001',
    invoice_date: new Date().toISOString(),
    due_date: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    customer: {
      name: 'Max Mustermann',
      company: 'Musterfirma GmbH',
      address: 'Musterstraße 123',
      postal_code: '12345',
      city: 'Musterstadt',
      customer_number: 'KD-001'
    },
    items: [
      { description: 'Webdesign - Startseite', quantity: 1, unit_price: 800, total: 800 },
      { description: 'Webdesign - Unterseiten (5 Stück)', quantity: 5, unit_price: 200, total: 1000 },
      { description: 'Logo-Erstellung', quantity: 1, unit_price: 350, total: 350 }
    ],
    subtotal: 2150,
    tax_rate: 19,
    tax_amount: 408.50,
    total_amount: 2558.50,
    terms: 'Zahlbar innerhalb von 14 Tagen nach Rechnungserhalt.',
    invoice_hash: 'abc123def456'
  };

  return createPortal(
    <div className="fixed top-0 left-0 right-0 bottom-0 w-screen h-screen z-[9999] overflow-hidden">
      <div className="w-full h-full flex flex-col bg-white dark:bg-gray-800">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 relative z-10">
          <div className="flex items-center gap-4">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="text-xl font-semibold bg-transparent border-none focus:ring-0 text-gray-900 dark:text-white"
              placeholder="Template-Name"
            />
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowPreview(!showPreview)}
              className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white border border-gray-300 dark:border-gray-600 rounded-lg transition-colors"
            >
              {showPreview ? <EyeOff size={16} /> : <Eye size={16} />}
              {showPreview ? 'Vorschau ausblenden' : 'Vorschau anzeigen'}
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50"
            >
              <Save size={16} />
              {saving ? 'Speichern...' : 'Speichern'}
            </button>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {error && (
          <div className="mx-6 mt-4 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 p-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left Panel - Settings */}
          <div className="w-80 flex-shrink-0 border-r border-gray-200 dark:border-gray-700 overflow-y-auto p-4 bg-gray-50 dark:bg-gray-900">
            <div className="space-y-6">
              {/* Logo Section */}
              <div>
                <h3 className="font-medium text-gray-900 dark:text-white mb-3">Logo</h3>
                <LogoUploader
                  logoPath={logoPath}
                  onUpload={handleLogoUpload}
                  onRemove={handleLogoRemove}
                />
              </div>

              {/* Style Settings */}
              <TemplateStylePanel
                styleSettings={styleSettings}
                onChange={setStyleSettings}
              />
            </div>
          </div>

          {/* Right Panel - Preview */}
          {showPreview && (
            <div className="flex-1 overflow-auto p-6 bg-gray-100 dark:bg-gray-950">
              <TemplatePreview
                invoice={sampleInvoice}
                settings={settings}
                styleSettings={styleSettings}
                logoPath={logoPath}
              />
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default TemplateEditor;
