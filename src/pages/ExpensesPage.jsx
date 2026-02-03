import { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import ExpenseList from '../components/expenses/ExpenseList';

const ExpensesPage = () => {
  const { refreshData } = useApp();

  // Daten neu laden wenn die Seite angezeigt wird
  useEffect(() => {
    refreshData();
  }, []);

  return <ExpenseList />;
};

export default ExpensesPage;
