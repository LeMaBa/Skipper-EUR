import { useState, useEffect } from 'react';
import { formatDateForInput } from '../../utils/formatDate';
import { useApp } from '../../context/AppContext';
import { storageService } from '../../services/storageService';
import { ocrService } from '../../services/ocrService';
import CurrencyInput from '../shared/CurrencyInput';
import FileUpload from '../shared/FileUpload';
import logger from '../../utils/logger';

const IncomeForm = ({ initialData, onSubmit, onCancel }) => {
  const { addIncome, updateIncome } = useApp();
  const [formData, setFormData] = useState({
    date: '',
    description: '',
    occasion: '',
    amount: 0,
    file_path: null,
    file_name: null
  });

  const [errors, setErrors] = useState({});
  const [uploadedFile, setUploadedFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => {
    if (initialData) {
      setFormData({
        date: formatDateForInput(initialData.date),
        description: initialData.description || '',
        occasion: initialData.occasion || '',
        amount: initialData.amount || 0,
        file_path: initialData.file_path || null,
        file_name: initialData.file_name || null
      });
    }
  }, [initialData]);

  const validate = () => {
    const newErrors = {};

    if (!formData.date) {
      newErrors.date = 'Datum ist erforderlich';
    } else if (new Date(formData.date) > new Date()) {
      newErrors.date = 'Datum darf nicht in der Zukunft liegen';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Auftraggeber ist erforderlich';
    }

    if (!formData.occasion.trim()) {
      newErrors.occasion = 'Törn/Anlass ist erforderlich';
    }

    if (!formData.amount || formData.amount <= 0) {
      newErrors.amount = 'Betrag muss größer als 0 sein';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    try {
      let result;

      if (initialData) {
        // Update
        result = await updateIncome(initialData.id, {
          date: formData.date,
          description: formData.description,
          occasion: formData.occasion,
          amount: formData.amount
        });

        // Neue Datei hochladen falls vorhanden
        if (uploadedFile) {
          const { path, fileName } = await storageService.uploadFile(
            uploadedFile,
            'income',
            initialData.id
          );
          await updateIncome(initialData.id, {
            file_path: path,
            file_name: fileName
          });
        }
      } else {
        // Erstellen
        result = await addIncome({
          date: formData.date,
          description: formData.description,
          occasion: formData.occasion,
          amount: formData.amount
        });

        // Datei hochladen falls vorhanden
        if (uploadedFile && result) {
          const { path, fileName } = await storageService.uploadFile(
            uploadedFile,
            'income',
            result.id
          );
          await updateIncome(result.id, {
            file_path: path,
            file_name: fileName
          });
        }
      }

      if (onSubmit) {
        onSubmit(result);
      }
    } catch (error) {
      logger.error('Error saving income:', error);
      alert('Fehler beim Speichern: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (file) => {
    setUploadedFile(file);
  };

  const handleFileRemove = () => {
    setUploadedFile(null);
    setFormData({ ...formData, file_path: null, file_name: null });
  };

  const handleScanReceipt = async (file) => {
    setIsScanning(true);
    try {
      const result = await ocrService.extractFromImage(file);
      if (result.success && result.data) {
        setFormData(prev => ({
          ...prev,
          date: result.data.date || prev.date,
          description: result.data.vendor || result.data.description || prev.description,
          occasion: result.data.description || prev.occasion,
          amount: result.data.amount || prev.amount
        }));
      } else {
        alert('OCR-Erkennung fehlgeschlagen: ' + (result.error || 'Unbekannter Fehler'));
      }
    } catch (error) {
      logger.error('OCR Error:', error);
      alert('Fehler bei der Beleg-Erkennung: ' + error.message);
    } finally {
      setIsScanning(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Datum */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Datum <span className="text-danger">*</span>
        </label>
        <input
          type="date"
          value={formData.date}
          onChange={(e) => setFormData({ ...formData, date: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          disabled={loading}
        />
        {errors.date && <p className="text-sm text-danger mt-1">{errors.date}</p>}
      </div>

      {/* Auftraggeber */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Auftraggeber <span className="text-danger">*</span>
        </label>
        <input
          type="text"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="z.B. Charter-Unternehmen XY"
          maxLength={200}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500"
          disabled={loading}
        />
        {errors.description && <p className="text-sm text-danger mt-1">{errors.description}</p>}
      </div>

      {/* Törn/Anlass */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Törn/Anlass <span className="text-danger">*</span>
        </label>
        <input
          type="text"
          value={formData.occasion}
          onChange={(e) => setFormData({ ...formData, occasion: e.target.value })}
          placeholder="z.B. Törn Kroatien"
          maxLength={200}
          className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent placeholder-gray-400 dark:placeholder-gray-500"
          disabled={loading}
        />
        {errors.occasion && <p className="text-sm text-danger mt-1">{errors.occasion}</p>}
      </div>

      {/* Betrag */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Betrag <span className="text-danger">*</span>
        </label>
        <CurrencyInput
          value={formData.amount}
          onChange={(value) => setFormData({ ...formData, amount: value })}
          disabled={loading}
        />
        {errors.amount && <p className="text-sm text-danger mt-1">{errors.amount}</p>}
      </div>

      {/* Beleg hochladen */}
      <div>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          Beleg (optional)
        </label>
        <FileUpload
          onFileSelect={handleFileSelect}
          currentFile={uploadedFile || (formData.file_name ? { name: formData.file_name } : null)}
          onRemove={handleFileRemove}
          onOCR={handleScanReceipt}
          isScanning={isScanning}
        />
      </div>

      {/* Buttons */}
      <div className="flex gap-3 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
          disabled={loading}
        >
          Abbrechen
        </button>
        <button
          type="submit"
          className="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50"
          disabled={loading}
        >
          {loading ? 'Speichert...' : initialData ? 'Aktualisieren' : 'Erstellen'}
        </button>
      </div>
    </form>
  );
};

export default IncomeForm;
