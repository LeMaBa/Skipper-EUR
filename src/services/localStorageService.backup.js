import { STORAGE_KEYS, DEFAULT_SETTINGS } from '../utils/constants';

/**
 * Lädt Daten aus dem LocalStorage
 * @param {string} key - Storage Key
 * @param {*} defaultValue - Default Wert falls nichts gespeichert
 * @returns {*} Gespeicherte Daten
 */
const loadFromStorage = (key, defaultValue = []) => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.error(`Error loading ${key} from localStorage:`, error);
    return defaultValue;
  }
};

/**
 * Speichert Daten im LocalStorage
 * @param {string} key - Storage Key
 * @param {*} data - Zu speichernde Daten
 */
const saveToStorage = (key, data) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    console.error(`Error saving ${key} to localStorage:`, error);
  }
};

// Income Service
export const incomeStorage = {
  getAll: () => loadFromStorage(STORAGE_KEYS.INCOME, []),
  save: (income) => saveToStorage(STORAGE_KEYS.INCOME, income),
  add: (item) => {
    const income = incomeStorage.getAll();
    const newItem = {
      ...item,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    const updated = [...income, newItem];
    incomeStorage.save(updated);
    return newItem;
  },
  update: (id, updates) => {
    const income = incomeStorage.getAll();
    const updated = income.map(item =>
      item.id === id
        ? { ...item, ...updates, updatedAt: new Date().toISOString() }
        : item
    );
    incomeStorage.save(updated);
    return updated.find(item => item.id === id);
  },
  delete: (id) => {
    const income = incomeStorage.getAll();
    const updated = income.filter(item => item.id !== id);
    incomeStorage.save(updated);
  }
};

// Expenses Service
export const expensesStorage = {
  getAll: () => loadFromStorage(STORAGE_KEYS.EXPENSES, []),
  save: (expenses) => saveToStorage(STORAGE_KEYS.EXPENSES, expenses),
  add: (item) => {
    const expenses = expensesStorage.getAll();
    const newItem = {
      ...item,
      id: Date.now().toString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    const updated = [...expenses, newItem];
    expensesStorage.save(updated);
    return newItem;
  },
  update: (id, updates) => {
    const expenses = expensesStorage.getAll();
    const updated = expenses.map(item =>
      item.id === id
        ? { ...item, ...updates, updatedAt: new Date().toISOString() }
        : item
    );
    expensesStorage.save(updated);
    return updated.find(item => item.id === id);
  },
  delete: (id) => {
    const expenses = expensesStorage.getAll();
    const updated = expenses.filter(item => item.id !== id);
    expensesStorage.save(updated);
  }
};

// Settings Service
export const settingsStorage = {
  get: () => loadFromStorage(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS),
  save: (settings) => saveToStorage(STORAGE_KEYS.SETTINGS, settings),
  update: (updates) => {
    const settings = settingsStorage.get();
    const updated = { ...settings, ...updates };
    settingsStorage.save(updated);
    return updated;
  }
};
