import { DEFAULT_STYLE_SETTINGS } from '../../services/templateService';

const TemplateStylePanel = ({ styleSettings, onChange }) => {
  const settings = { ...DEFAULT_STYLE_SETTINGS, ...styleSettings };

  const handleChange = (key, value) => {
    onChange({ ...settings, [key]: value });
  };

  const colorInputClass = "w-full h-10 rounded border border-gray-300 dark:border-gray-600 cursor-pointer";
  const selectClass = "w-full px-3 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-primary focus:border-transparent";
  const checkboxClass = "w-4 h-4 text-primary bg-white dark:bg-gray-800 border-gray-300 dark:border-gray-600 rounded focus:ring-primary";

  return (
    <div className="space-y-6">
      {/* Farben */}
      <div>
        <h3 className="font-medium text-gray-900 dark:text-white mb-3">Farben</h3>
        <div className="space-y-3">
          <div>
            <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
              Primärfarbe
            </label>
            <div className="flex gap-2">
              <input
                type="color"
                value={settings.primaryColor}
                onChange={(e) => handleChange('primaryColor', e.target.value)}
                className={colorInputClass}
              />
              <input
                type="text"
                value={settings.primaryColor}
                onChange={(e) => handleChange('primaryColor', e.target.value)}
                className="flex-1 px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
              Sekundärfarbe
            </label>
            <div className="flex gap-2">
              <input
                type="color"
                value={settings.secondaryColor}
                onChange={(e) => handleChange('secondaryColor', e.target.value)}
                className={colorInputClass}
              />
              <input
                type="text"
                value={settings.secondaryColor}
                onChange={(e) => handleChange('secondaryColor', e.target.value)}
                className="flex-1 px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
              Textfarbe
            </label>
            <div className="flex gap-2">
              <input
                type="color"
                value={settings.textColor}
                onChange={(e) => handleChange('textColor', e.target.value)}
                className={colorInputClass}
              />
              <input
                type="text"
                value={settings.textColor}
                onChange={(e) => handleChange('textColor', e.target.value)}
                className="flex-1 px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-800 text-gray-900 dark:text-white"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Logo-Position */}
      <div>
        <h3 className="font-medium text-gray-900 dark:text-white mb-3">Logo</h3>
        <div className="space-y-3">
          <div>
            <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
              Position
            </label>
            <select
              value={settings.logoPosition}
              onChange={(e) => handleChange('logoPosition', e.target.value)}
              className={selectClass}
            >
              <option value="left">Links</option>
              <option value="center">Zentriert</option>
              <option value="right">Rechts</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
              Maximale Breite
            </label>
            <select
              value={settings.logoMaxWidth}
              onChange={(e) => handleChange('logoMaxWidth', e.target.value)}
              className={selectClass}
            >
              <option value="100px">100px</option>
              <option value="150px">150px</option>
              <option value="200px">200px</option>
              <option value="250px">250px</option>
            </select>
          </div>
        </div>
      </div>

      {/* Typografie */}
      <div>
        <h3 className="font-medium text-gray-900 dark:text-white mb-3">Typografie</h3>
        <div className="space-y-3">
          <div>
            <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
              Schriftart
            </label>
            <select
              value={settings.fontFamily}
              onChange={(e) => handleChange('fontFamily', e.target.value)}
              className={selectClass}
            >
              <option value="Helvetica, Arial, sans-serif">Helvetica / Arial</option>
              <option value="Georgia, serif">Georgia</option>
              <option value="'Times New Roman', Times, serif">Times New Roman</option>
              <option value="'Courier New', Courier, monospace">Courier New</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
              Schriftgröße
            </label>
            <select
              value={settings.fontSize}
              onChange={(e) => handleChange('fontSize', e.target.value)}
              className={selectClass}
            >
              <option value="9px">Klein (9px)</option>
              <option value="10px">Normal (10px)</option>
              <option value="11px">Mittel (11px)</option>
              <option value="12px">Groß (12px)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Layout */}
      <div>
        <h3 className="font-medium text-gray-900 dark:text-white mb-3">Layout</h3>
        <div className="space-y-3">
          <div>
            <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
              Header-Stil
            </label>
            <select
              value={settings.headerLayout}
              onChange={(e) => handleChange('headerLayout', e.target.value)}
              className={selectClass}
            >
              <option value="modern">Modern</option>
              <option value="classic">Klassisch</option>
              <option value="minimal">Minimal</option>
            </select>
          </div>
          <div>
            <label className="block text-sm text-gray-600 dark:text-gray-400 mb-1">
              Footer-Stil
            </label>
            <select
              value={settings.footerLayout}
              onChange={(e) => handleChange('footerLayout', e.target.value)}
              className={selectClass}
            >
              <option value="columns">Spalten</option>
              <option value="centered">Zentriert</option>
            </select>
          </div>
        </div>
      </div>

      {/* Optionen */}
      <div>
        <h3 className="font-medium text-gray-900 dark:text-white mb-3">Optionen</h3>
        <div className="space-y-3">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.showBankDetails}
              onChange={(e) => handleChange('showBankDetails', e.target.checked)}
              className={checkboxClass}
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">
              Bankverbindung anzeigen
            </span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.showPageNumbers}
              onChange={(e) => handleChange('showPageNumbers', e.target.checked)}
              className={checkboxClass}
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">
              Seitenzahlen anzeigen
            </span>
          </label>
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.alternateRowBackground}
              onChange={(e) => handleChange('alternateRowBackground', e.target.checked)}
              className={checkboxClass}
            />
            <span className="text-sm text-gray-700 dark:text-gray-300">
              Zebrastreifen in Tabelle
            </span>
          </label>
        </div>
      </div>

      {/* Reset */}
      <div className="pt-4 border-t border-gray-200 dark:border-gray-700">
        <button
          onClick={() => onChange(DEFAULT_STYLE_SETTINGS)}
          className="text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 transition-colors"
        >
          Auf Standardwerte zurücksetzen
        </button>
      </div>
    </div>
  );
};

export default TemplateStylePanel;
