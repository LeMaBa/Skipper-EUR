import { useState, useRef } from 'react';
import { Upload, Trash2, Image } from 'lucide-react';
import { templateService } from '../../services/templateService';
import logger from '../../utils/logger';

const LogoUploader = ({ logoPath, onUpload, onRemove }) => {
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);

  const logoUrl = logoPath ? templateService.getLogoUrl(logoPath) : null;

  const handleFileSelect = async (file) => {
    if (!file) return;

    // Validierung
    const validTypes = ['image/png', 'image/jpeg', 'image/gif', 'image/svg+xml'];
    if (!validTypes.includes(file.type)) {
      alert('Bitte wählen Sie ein Bild (PNG, JPG, GIF oder SVG)');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Das Bild darf maximal 5 MB groß sein');
      return;
    }

    setUploading(true);
    try {
      await onUpload(file);
    } catch (err) {
      logger.error('Logo upload failed:', err);
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    handleFileSelect(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleInputChange = (e) => {
    const file = e.target.files[0];
    handleFileSelect(file);
  };

  if (logoUrl) {
    return (
      <div className="space-y-3">
        <div className="relative bg-gray-100 dark:bg-gray-800 rounded-lg p-4 flex items-center justify-center">
          <img
            src={logoUrl}
            alt="Logo"
            className="max-w-full max-h-24 object-contain"
          />
        </div>
        <button
          onClick={onRemove}
          className="flex items-center gap-2 text-sm text-red-600 dark:text-red-400 hover:text-red-700 dark:hover:text-red-300 transition-colors"
        >
          <Trash2 size={14} />
          Logo entfernen
        </button>
      </div>
    );
  }

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onClick={() => fileInputRef.current?.click()}
      className={`
        relative border-2 border-dashed rounded-lg p-6 cursor-pointer transition-colors
        ${dragOver
          ? 'border-primary bg-blue-50 dark:bg-blue-900/20'
          : 'border-gray-300 dark:border-gray-600 hover:border-primary dark:hover:border-blue-500'
        }
        ${uploading ? 'opacity-50 pointer-events-none' : ''}
      `}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/gif,image/svg+xml"
        onChange={handleInputChange}
        className="hidden"
      />

      <div className="flex flex-col items-center gap-2 text-center">
        {uploading ? (
          <>
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <span className="text-sm text-gray-500 dark:text-gray-400">
              Hochladen...
            </span>
          </>
        ) : (
          <>
            <div className="w-12 h-12 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
              <Image className="text-gray-400" size={24} />
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              <span className="text-primary font-medium">Logo hochladen</span>
              <span className="block text-xs mt-1">
                PNG, JPG, GIF oder SVG (max. 5 MB)
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default LogoUploader;
