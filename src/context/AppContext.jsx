import { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { incomeService } from '../services/incomeService';
import { expenseService } from '../services/expenseService';
import { settingsService } from '../services/settingsService';
import { statsService } from '../services/statsService';
import { categoryService } from '../services/categoryService';
import SetupDialog from '../components/setup/SetupDialog';
import logger from '../utils/logger';

const AppContext = createContext();

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};

export const AppProvider = ({ children }) => {
  const { user } = useAuth();
  const [income, setIncome] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [settings, setSettings] = useState({
    year: new Date().getFullYear(),
    name: '',
    tax_number: '',
    small_business_limit: 100000
  });
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showSetup, setShowSetup] = useState(false);

  // Daten beim Start laden
  useEffect(() => {
    if (!user) {
      setLoading(false);
      setIncome([]);
      setExpenses([]);
      setSettings({
        year: new Date().getFullYear(),
        name: '',
        tax_number: '',
        small_business_limit: 100000
      });
      return;
    }

    loadData();
  }, [user]);

  // Daten neu laden wenn sich das Jahr ändert
  useEffect(() => {
    if (user && settings.year) {
      loadYearData();
    }
  }, [settings.year]);

  const loadData = async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError(null);

      // Settings laden um das Jahr zu bekommen
      const settingsData = await settingsService.get().catch(() => ({
        year: new Date().getFullYear(),
        name: '',
        tax_number: '',
        small_business_limit: 100000,
        setup_completed: false
      }));

      // Setup-Dialog anzeigen wenn noch nicht abgeschlossen
      if (!settingsData.setup_completed) {
        setShowSetup(true);
      }

      // Mit dem Jahr aus den Settings die Daten laden
      const [incomeData, expensesData, categoriesData] = await Promise.all([
        incomeService.getAll(settingsData.year).catch(() => []),
        expenseService.getAll(settingsData.year).catch(() => []),
        categoryService.getAll().catch(() => [])
      ]);

      setSettings(settingsData);
      setIncome(incomeData);
      setExpenses(expensesData);
      setCategories(categoriesData);
    } catch (err) {
      logger.error('Error loading data:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Nur Einnahmen und Ausgaben für ein bestimmtes Jahr neu laden
  const loadYearData = async () => {
    if (!user || !settings.year) return;

    try {
      setLoading(true);
      setError(null);

      const [incomeData, expensesData] = await Promise.all([
        incomeService.getAll(settings.year).catch(() => []),
        expenseService.getAll(settings.year).catch(() => [])
      ]);

      setIncome(incomeData);
      setExpenses(expensesData);
    } catch (err) {
      logger.error('Error loading year data:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Income CRUD
  const addIncome = async (incomeData) => {
    try {
      const newIncome = await incomeService.create(incomeData);
      setIncome(prev => [newIncome, ...prev]);
      return newIncome;
    } catch (err) {
      logger.error('Error adding income:', err);
      throw err;
    }
  };

  const updateIncome = async (id, incomeData) => {
    try {
      const updated = await incomeService.update(id, incomeData);
      setIncome(prev => prev.map(item => item.id === id ? updated : item));
      return updated;
    } catch (err) {
      logger.error('Error updating income:', err);
      throw err;
    }
  };

  const deleteIncome = async (id) => {
    try {
      await incomeService.delete(id);
      setIncome(prev => prev.filter(item => item.id !== id));
    } catch (err) {
      logger.error('Error deleting income:', err);
      throw err;
    }
  };

  // Expense CRUD
  const addExpense = async (expenseData) => {
    try {
      const newExpense = await expenseService.create(expenseData);
      setExpenses(prev => [newExpense, ...prev]);
      return newExpense;
    } catch (err) {
      logger.error('Error adding expense:', err);
      throw err;
    }
  };

  const updateExpense = async (id, expenseData) => {
    try {
      const updated = await expenseService.update(id, expenseData);
      setExpenses(prev => prev.map(item => item.id === id ? updated : item));
      return updated;
    } catch (err) {
      logger.error('Error updating expense:', err);
      throw err;
    }
  };

  const deleteExpense = async (id) => {
    try {
      await expenseService.delete(id);
      setExpenses(prev => prev.filter(item => item.id !== id));
    } catch (err) {
      logger.error('Error deleting expense:', err);
      throw err;
    }
  };

  // Category CRUD
  const addCategory = async (categoryData) => {
    try {
      const newCategory = await categoryService.create(categoryData);
      setCategories(prev => [...prev, newCategory].sort((a, b) => a.sort_order - b.sort_order));
      return newCategory;
    } catch (err) {
      logger.error('Error adding category:', err);
      throw err;
    }
  };

  const updateCategory = async (id, categoryData) => {
    try {
      const updated = await categoryService.update(id, categoryData);
      setCategories(prev => prev.map(item => item.id === id ? updated : item));
      return updated;
    } catch (err) {
      logger.error('Error updating category:', err);
      throw err;
    }
  };

  const deleteCategory = async (id) => {
    try {
      await categoryService.delete(id);
      setCategories(prev => prev.filter(item => item.id !== id));
    } catch (err) {
      logger.error('Error deleting category:', err);
      throw err;
    }
  };

  // Settings
  const updateSettings = async (settingsData) => {
    try {
      const updated = await settingsService.save(settingsData);
      setSettings(updated);
      return updated;
    } catch (err) {
      logger.error('Error updating settings:', err);
      throw err;
    }
  };

  // Setup abschließen
  const completeSetup = async (setupData, skipped) => {
    try {
      const settingsData = {
        ...setupData,
        setup_completed: true,
        year: settings.year // Jahr beibehalten
      };

      const updated = await settingsService.save(settingsData);
      setSettings(updated);
      setShowSetup(false);

      if (!skipped) {
        // Success-Nachricht nur wenn nicht übersprungen
        logger.info('Setup erfolgreich abgeschlossen');
      }
    } catch (err) {
      logger.error('Error completing setup:', err);
      throw err;
    }
  };

  // Stats (alte Methoden für Kompatibilität)
  const getTotalIncome = () => {
    return income.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
  };

  const getTotalExpenses = () => {
    return expenses.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
  };

  const getProfit = () => {
    return getTotalIncome() - getTotalExpenses();
  };

  // Neue Stats-Methode
  const getStats = async () => {
    try {
      return await statsService.getSummary(settings.year);
    } catch (err) {
      logger.error('Error getting stats:', err);
      // Fallback zu lokalen Berechnungen
      return {
        income: getTotalIncome(),
        expenses: getTotalExpenses(),
        profit: getProfit(),
        incomeCount: income.length,
        expenseCount: expenses.length
      };
    }
  };

  const value = {
    income,
    expenses,
    categories,
    settings,
    loading,
    error,
    isLoading: loading, // Alias für Kompatibilität
    addIncome,
    updateIncome,
    deleteIncome,
    addExpense,
    updateExpense,
    deleteExpense,
    addCategory,
    updateCategory,
    deleteCategory,
    updateSettings,
    getStats,
    getTotalIncome,
    getTotalExpenses,
    getProfit,
    refreshData: loadData
  };

  return (
    <AppContext.Provider value={value}>
      {children}

      {/* Setup Dialog für neue User */}
      <SetupDialog
        isOpen={showSetup}
        onComplete={completeSetup}
      />
    </AppContext.Provider>
  );
};
