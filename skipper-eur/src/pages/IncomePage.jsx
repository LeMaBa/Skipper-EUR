import { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import IncomeList from '../components/income/IncomeList';

const IncomePage = () => {
  const { refreshData } = useApp();

  // Daten neu laden wenn die Seite angezeigt wird
  useEffect(() => {
    refreshData();
  }, []);

  return <IncomeList />;
};

export default IncomePage;
