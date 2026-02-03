import { useState, useEffect } from 'react';
import { formatDateForInput } from '../../utils/formatDate';
import { generateReceiptNo } from '../../utils/generateReceiptNo';
import { CATEGORIES } from '../../utils/constants';
import CurrencyInput from '../shared/CurrencyInput';
import FileUpload from '../shared/FileUpload';
import { useApp } from '../../context/AppContext';

const ExpenseForm = ({ initialData, onSubmit, onCancel }) => {
  const { expenses } = useApp();
  const [formData, setFormData] = useState({
    date: '',
    description: '',
    category: '',
    receiptNo: '',
    amount: 0,
    filePath: null,
    fileName: null
  });

  const [errors, setErrors] = useState({});
  const [uploadedFile, setUploadedFile] = useState(null);

  useEffect(() => {
    if (initialData) {
      setFormData({
        date: formatDateForInput(initialData.date),
        description: initialData.description || '',
        category: initialData.category || '',
        receiptNo: initialData.receiptNo || '',
        amount: initialData.amount || 0,
        filePath: initialData.filePath || null,
        fileName: initialData.fileName || null
      });
    } else {
      // Auto-generate receipt number for new expenses
      setFormData(prev => ({
        ...prev,
        receiptNo: generateReceiptNo(expenses)
      }));
    }
  }, [initialData, expenses]);

  const validate = () => {
    const newErrors = {};

    if (!formData.date) {
      newErrors.date = 'Datum ist erforderlich';
    } else if (new Date(formData.date) > new Date()) {
      newErrors.date = 'Datum darf nicht in der Zukunft liegen';
    }

    if (!formData.description.trim()) {
      newErrors.description = 'Beschreibung ist erforderlich';
    }

    if (!formData.category) {
      newErrors.category = 'Kategorie ist erforderlich';
    }

    if (!formData.receiptNo.trim()) {
      newErrors.receiptNo = 'Beleg-Nr. ist erforderlich';
    }

    if (!formData.amount || formData.amount <= 0) {
      newErrors.amount = 'Betrag muss größer als 0 sein';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validate()) {
      const submitData = { ...formData };
      if (uploadedFile) {
        // In einer echten App würde hier der Upload stattfinden
        // Für jetzt speichern wir nur den Dateinamen
        submitData.fileName = uploadedFile.name;
        submitData.filePath = URL.createObjectURL(uploadedFile);
      }
      onSubmit(submitData);
    }
  };

  const handleFileSelect = (file) => {
    setUploadedFile(file);
  };

  const handleFileRemove = () => {
    setUploadedFile(null);
    setFormData({ ...formData, filePath: null, fileName: null });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Datum */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Datum <span className="text-danger">*</span>
        </label>
        <input
          type="date"
          value={formData.date}
          onChange={(e) => setFormData({ ...formData, date: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
        />
        {errors.date && <p className="text-sm text-danger mt-1">{errors.date}</p>}
      </div>

      {/* Beschreibung */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Beschreibung <span className="text-danger">*</span>
        </label>
        <input
          type="text"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="z.B. SSS Prüfungsgebühr"
          maxLength={200}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
        />
        {errors.description && <p className="text-sm text-danger mt-1">{errors.description}</p>}
      </div>

      {/* Kategorie */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Kategorie <span className="text-danger">*</span>
        </label>
        <select
          value={formData.category}
          onChange={(e) => setFormData({ ...formData, category: e.target.value })}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
        >
          <option value="">Kategorie wählen...</option>
          {Object.values(CATEGORIES).map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </select>
        {errors.category && <p className="text-sm text-danger mt-1">{errors.category}</p>}
      </div>

      {/* Beleg-Nr. */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Beleg-Nr. <span className="text-danger">*</span>
        </label>
        <input
          type="text"
          value={formData.receiptNo}
          onChange={(e) => setFormData({ ...formData, receiptNo: e.target.value })}
          placeholder="z.B. R-001"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
        />
        {errors.receiptNo && <p className="text-sm text-danger mt-1">{errors.receiptNo}</p>}
        <p className="text-xs text-gray-500 mt-1">
          Wird automatisch generiert, kann aber angepasst werden
        </p>
      </div>

      {/* Betrag */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Betrag <span className="text-danger">*</span>
        </label>
        <CurrencyInput
          value={formData.amount}
          onChange={(value) => setFormData({ ...formData, amount: value })}
        />
        {errors.amount && <p className="text-sm text-danger mt-1">{errors.amount}</p>}
      </div>

      {/* Beleg hochladen */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Beleg (optional)
        </label>
        <FileUpload
          onFileSelect={handleFileSelect}
          currentFile={uploadedFile || (formData.fileName ? { name: formData.fileName } : null)}
          onRemove={handleFileRemove}
        />
      </div>

      {/* Buttons */}
      <div className="flex gap-3 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
        >
          Abbrechen
        </button>
        <button
          type="submit"
          className="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors"
        >
          {initialData ? 'Aktualisieren' : 'Erstellen'}
        </button>
      </div>
    </form>
  );
};

export default ExpenseForm;
