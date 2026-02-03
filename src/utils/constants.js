// Kategorien für Ausgaben
export const CATEGORIES = {
  FORTBILDUNG: 'Fortbildung',
  REISEKOSTEN: 'Reisekosten',
  UNTERKUNFT: 'Unterkunft',
  ARBEITSMITTEL: 'Arbeitsmittel',
  VERSICHERUNG: 'Versicherung',
  KLEIDUNG_ANTEILIG: 'Kleidung (anteilig)',
  SONSTIGE: 'Sonstige'
};

// Kategorie-Farben
export const CATEGORY_COLORS = {
  [CATEGORIES.FORTBILDUNG]: '#3B82F6',      // Blau
  [CATEGORIES.REISEKOSTEN]: '#10B981',      // Grün
  [CATEGORIES.UNTERKUNFT]: '#F59E0B',       // Orange
  [CATEGORIES.ARBEITSMITTEL]: '#8B5CF6',    // Violett
  [CATEGORIES.VERSICHERUNG]: '#EF4444',     // Rot
  [CATEGORIES.KLEIDUNG_ANTEILIG]: '#EC4899', // Pink
  [CATEGORIES.SONSTIGE]: '#6B7280'          // Grau
};

// LocalStorage Keys
export const STORAGE_KEYS = {
  INCOME: 'skipper_eur_income',
  EXPENSES: 'skipper_eur_expenses',
  SETTINGS: 'skipper_eur_settings'
};

// Default Settings
export const DEFAULT_SETTINGS = {
  year: new Date().getFullYear(),
  name: '',
  taxNumber: '',
  smallBusinessLimit: 100000
};
