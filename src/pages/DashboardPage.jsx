import { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import StatsGrid from '../components/dashboard/StatsGrid';
import CategoryPieChart from '../components/dashboard/CategoryPieChart';
import MonthlyBarChart from '../components/dashboard/MonthlyBarChart';
import QuickActions from '../components/dashboard/QuickActions';
import RevenueChart from '../components/dashboard/RevenueChart';
import CashflowForecast from '../components/dashboard/CashflowForecast';
import TopCustomers from '../components/dashboard/TopCustomers';

const DashboardPage = () => {
  const { isLoading, refreshData } = useApp();

  // Daten neu laden wenn das Dashboard angezeigt wird
  useEffect(() => {
    refreshData();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Lädt...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Dashboard</h2>

      {/* Stats Grid */}
      <StatsGrid />

      {/* Quick Actions */}
      <QuickActions />

      {/* Kumulierter Umsatz & Gewinn */}
      <RevenueChart />

      {/* Monatlicher Verlauf + Ausgaben nach Kategorie */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <MonthlyBarChart />
        <CategoryPieChart />
      </div>

      {/* Cashflow-Prognose + Top Kunden */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <CashflowForecast />
        <TopCustomers />
      </div>
    </div>
  );
};

export default DashboardPage;
