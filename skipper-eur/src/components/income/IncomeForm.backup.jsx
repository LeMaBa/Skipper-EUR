import { useState, useEffect } from 'react';
import { formatDateForInput } from '../../utils/formatDate';
import CurrencyInput from '../shared/CurrencyInput';
import FileUpload from '../shared/FileUpload';

const IncomeForm = ({ initialData, onSubmit, onCancel }) => {
  const [formData, setFormData] = useState({
    date: '',
    description: '',
    occasion: '',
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
        occasion: initialData.occasion || '',
        amount: initialData.amount || 0,
        filePath: initialData.filePath || null,
        fileName: initialData.fileName || null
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

      {/* Auftraggeber */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Auftraggeber <span className="text-danger">*</span>
        </label>
        <input
          type="text"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="z.B. Charter-Unternehmen XY"
          maxLength={200}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
        />
        {errors.description && <p className="text-sm text-danger mt-1">{errors.description}</p>}
      </div>

      {/* Törn/Anlass */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Törn/Anlass <span className="text-danger">*</span>
        </label>
        <input
          type="text"
          value={formData.occasion}
          onChange={(e) => setFormData({ ...formData, occasion: e.target.value })}
          placeholder="z.B. Törn Kroatien"
          maxLength={200}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
        />
        {errors.occasion && <p className="text-sm text-danger mt-1">{errors.occasion}</p>}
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

export default IncomeForm;
