import { createContext, useContext, useState, useEffect } from 'react';
import { settingsStorage, incomeStorage, expensesStorage } from '../services/storageService';

const AppContext = createContext();

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};

export const AppProvider = ({ children }) => {
  const [settings, setSettings] = useState(settingsStorage.get());
  const [income, setIncome] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load data on mount
  useEffect(() => {
    try {
      const loadedIncome = incomeStorage.getAll();
      const loadedExpenses = expensesStorage.getAll();
      setIncome(loadedIncome);
      setExpenses(loadedExpenses);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Update settings
  const updateSettings = (updates) => {
    const updated = settingsStorage.update(updates);
    setSettings(updated);
  };

  // Income methods
  const addIncome = (item) => {
    const newItem = incomeStorage.add(item);
    setIncome(prev => [...prev, newItem]);
    return newItem;
  };

  const updateIncome = (id, updates) => {
    const updated = incomeStorage.update(id, updates);
    setIncome(prev => prev.map(item => item.id === id ? updated : item));
    return updated;
  };

  const deleteIncome = (id) => {
    incomeStorage.delete(id);
    setIncome(prev => prev.filter(item => item.id !== id));
  };

  // Expenses methods
  const addExpense = (item) => {
    const newItem = expensesStorage.add(item);
    setExpenses(prev => [...prev, newItem]);
    return newItem;
  };

  const updateExpense = (id, updates) => {
    const updated = expensesStorage.update(id, updates);
    setExpenses(prev => prev.map(item => item.id === id ? updated : item));
    return updated;
  };

  const deleteExpense = (id) => {
    expensesStorage.delete(id);
    setExpenses(prev => prev.filter(item => item.id !== id));
  };

  // Statistics
  const getTotalIncome = () => {
    return income.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
  };

  const getTotalExpenses = () => {
    return expenses.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
  };

  const getProfit = () => {
    return getTotalIncome() - getTotalExpenses();
  };

  const value = {
    settings,
    updateSettings,
    income,
    addIncome,
    updateIncome,
    deleteIncome,
    expenses,
    addExpense,
    updateExpense,
    deleteExpense,
    getTotalIncome,
    getTotalExpenses,
    getProfit,
    isLoading
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
