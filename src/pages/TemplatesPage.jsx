import { useState, useEffect } from 'react';
import { Plus, FileText, Star, Trash2, Edit2 } from 'lucide-react';
import { templateService, DEFAULT_STYLE_SETTINGS } from '../services/templateService';
import TemplateEditor from '../components/templates/TemplateEditor';
import Modal from '../components/shared/Modal';
import ConfirmDialog from '../components/shared/ConfirmDialog';
import LoadingSpinner from '../components/shared/LoadingSpinner';
import EmptyState from '../components/shared/EmptyState';

const TemplatesPage = () => {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      setLoading(true);
      const data = await templateService.getAll();
      setTemplates(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTemplate = () => {
    // Neues Template-Objekt ohne DB-Eintrag
    setSelectedTemplate({
      id: null, // null = neues Template
      name: 'Neues Template',
      html_content: '',
      style_settings: DEFAULT_STYLE_SETTINGS,
      logo_path: null
    });
    setIsEditorOpen(true);
  };

  const handleEditTemplate = (template) => {
    setSelectedTemplate(template);
    setIsEditorOpen(true);
  };

  const handleSetDefault = async (template) => {
    try {
      await templateService.setAsDefault(template.id);
      loadTemplates();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteTemplate = async () => {
    if (!deleteConfirm) return;

    try {
      await templateService.delete(deleteConfirm.id);
      setDeleteConfirm(null);
      loadTemplates();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEditorClose = () => {
    setIsEditorOpen(false);
    setSelectedTemplate(null);
    loadTemplates();
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
          Rechnungs-Templates
        </h2>
        <button
          onClick={handleCreateTemplate}
          className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
        >
          <Plus size={18} />
          Neues Template
        </button>
      </div>

      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 p-4 rounded-lg">
          {error}
        </div>
      )}

      {templates.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="Keine Templates vorhanden"
          description="Erstellen Sie Ihr erstes Rechnungs-Template um loszulegen."
          action={
            <button
              onClick={handleCreateTemplate}
              className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors"
            >
              <Plus size={18} />
              Template erstellen
            </button>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {templates.map((template) => (
            <div
              key={template.id}
              className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4 hover:shadow-lg transition-shadow"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <FileText className="text-gray-400" size={20} />
                  <h3 className="font-medium text-gray-900 dark:text-white">
                    {template.name}
                  </h3>
                </div>
                {template.is_default && (
                  <span className="flex items-center gap-1 text-xs bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-400 px-2 py-1 rounded">
                    <Star size={12} fill="currentColor" />
                    Standard
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2 mb-4">
                <span
                  className="w-5 h-5 rounded-full border border-gray-300"
                  style={{ backgroundColor: template.style_settings?.primaryColor || '#3B82F6' }}
                  title="Primärfarbe"
                />
                <span
                  className="w-5 h-5 rounded-full border border-gray-300"
                  style={{ backgroundColor: template.style_settings?.secondaryColor || '#6B7280' }}
                  title="Sekundärfarbe"
                />
                {template.logo_path && (
                  <span className="text-xs text-gray-500 dark:text-gray-400 flex items-center">
                    Logo vorhanden
                  </span>
                )}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleEditTemplate(template)}
                  className="flex-1 flex items-center justify-center gap-1 text-sm text-gray-600 dark:text-gray-400 hover:text-primary dark:hover:text-blue-400 py-2 border border-gray-200 dark:border-gray-700 rounded hover:border-primary dark:hover:border-blue-400 transition-colors"
                >
                  <Edit2 size={14} />
                  Bearbeiten
                </button>
                {!template.is_default && (
                  <>
                    <button
                      onClick={() => handleSetDefault(template)}
                      className="flex items-center justify-center gap-1 text-sm text-gray-600 dark:text-gray-400 hover:text-yellow-600 dark:hover:text-yellow-400 px-3 py-2 border border-gray-200 dark:border-gray-700 rounded hover:border-yellow-400 transition-colors"
                      title="Als Standard setzen"
                    >
                      <Star size={14} />
                    </button>
                    <button
                      onClick={() => setDeleteConfirm(template)}
                      className="flex items-center justify-center gap-1 text-sm text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 px-3 py-2 border border-gray-200 dark:border-gray-700 rounded hover:border-red-400 transition-colors"
                      title="Löschen"
                    >
                      <Trash2 size={14} />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Template Editor Modal */}
      {isEditorOpen && selectedTemplate && (
        <TemplateEditor
          template={selectedTemplate}
          onClose={handleEditorClose}
          onSave={loadTemplates}
        />
      )}

      {/* Delete Confirmation */}
      <ConfirmDialog
        isOpen={!!deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onConfirm={handleDeleteTemplate}
        title="Template löschen"
        message={`Möchten Sie das Template "${deleteConfirm?.name}" wirklich löschen?`}
        confirmLabel="Löschen"
        danger
      />
    </div>
  );
};

export default TemplatesPage;
