import { useState, useRef } from 'react';
import { Upload, X, FileText, Image, Scan, Loader2, Camera } from 'lucide-react';

const FileUpload = ({ onFileSelect, currentFile, onRemove, onOCR, isScanning = false, accept = 'image/*,.pdf' }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [preview, setPreview] = useState(null);
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleFile(files[0]);
    }
  };

  const handleFileInput = (e) => {
    const files = e.target.files;
    if (files.length > 0) {
      handleFile(files[0]);
    }
  };

  const handleFile = (file) => {
    // Validierung: Max 10MB
    if (file.size > 10 * 1024 * 1024) {
      alert('Datei ist zu groß. Maximale Größe: 10 MB');
      return;
    }

    // Validierung: Dateityp
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/heic', 'application/pdf'];
    if (!validTypes.includes(file.type)) {
      alert('Ungültiger Dateityp. Erlaubt: JPG, PNG, HEIC, PDF');
      return;
    }

    // Preview für Bilder erstellen
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreview(e.target.result);
      };
      reader.readAsDataURL(file);
    } else {
      setPreview(null);
    }

    onFileSelect(file);
  };

  const handleRemoveClick = () => {
    setPreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    if (cameraInputRef.current) {
      cameraInputRef.current.value = '';
    }
    onRemove();
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const handleCameraClick = () => {
    cameraInputRef.current?.click();
  };

  if (currentFile || preview) {
    return (
      <div className="border-2 border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 rounded-lg p-4">
        <div className="flex items-start gap-3">
          {preview ? (
            <img src={preview} alt="Preview" className="w-20 h-20 object-cover rounded" />
          ) : currentFile?.type?.startsWith('image/') ? (
            <Image className="text-gray-400 dark:text-gray-500" size={40} />
          ) : (
            <FileText className="text-gray-400 dark:text-gray-500" size={40} />
          )}

          <div className="flex-1">
            <p className="text-sm font-medium text-gray-900 dark:text-gray-100">
              {currentFile?.name || 'Beleg'}
            </p>
            {currentFile?.size && (
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {(currentFile.size / 1024).toFixed(1)} KB
              </p>
            )}
          </div>

          <div className="flex gap-2">
            {onOCR && currentFile?.type?.startsWith('image/') && (
              <button
                type="button"
                onClick={() => onOCR(currentFile)}
                disabled={isScanning}
                className="flex items-center gap-1 px-3 py-1.5 text-sm bg-primary text-white rounded-lg hover:bg-blue-600 transition-colors disabled:opacity-50"
              >
                {isScanning ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Scannt...</span>
                  </>
                ) : (
                  <>
                    <Scan size={16} />
                    <span>Scannen</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={handleRemoveClick}
              disabled={isScanning}
              className="text-gray-400 dark:text-gray-500 hover:text-red-600 dark:hover:text-red-400 transition-colors disabled:opacity-50"
            >
              <X size={20} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div
        onClick={handleClick}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-lg p-4 md:p-6 text-center cursor-pointer transition-colors ${
          isDragging
            ? 'border-primary bg-blue-50 dark:bg-blue-900/20'
            : 'border-gray-300 dark:border-gray-600 hover:border-gray-400 dark:hover:border-gray-500 bg-white dark:bg-gray-800'
        }`}
      >
        <Upload className="mx-auto mb-2 md:mb-3 text-gray-400 dark:text-gray-500" size={32} />
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
          <span className="md:hidden">Datei hochladen</span>
          <span className="hidden md:inline">Klicken zum Hochladen oder Datei hierher ziehen</span>
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          JPG, PNG, HEIC oder PDF (max. 10 MB)
        </p>
      </div>

      {/* Camera button - visible only on mobile */}
      <button
        type="button"
        onClick={handleCameraClick}
        className="md:hidden w-full mt-2 flex items-center justify-center gap-2 px-4 py-3 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
      >
        <Camera size={20} />
        <span className="text-sm font-medium">Foto aufnehmen</span>
      </button>

      {/* Regular file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept={accept}
        onChange={handleFileInput}
        className="hidden"
      />

      {/* Camera input - uses native camera on mobile */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileInput}
        className="hidden"
      />
    </div>
  );
};

export default FileUpload;
