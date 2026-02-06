import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, DollarSign, AlertCircle, AlertTriangle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrency } from '../../utils/formatCurrency';
import { incomeService } from '../../services/incomeService';
import { expenseService } from '../../services/expenseService';
import { dunningService } from '../../services/dunningService';
import logger from '../../utils/logger';
import StatCard from './StatCard';

const StatsGrid = () => {
  const { income, expenses, getTotalIncome, getTotalExpenses, getProfit, settings } = useApp();
  const [overdueStats, setOverdueStats] = useState(null);
  const [prevYearData, setPrevYearData] = useState(null);

  const totalIncome = getTotalIncome();
  const totalExpenses = getTotalExpenses();
  const profit = getProfit();
  const smallBusinessLimit = settings?.small_business_limit || 100000;
  const smallBusinessPercentage = (totalIncome / smallBusinessLimit) * 100;

  useEffect(() => {
    loadOverdueStats();
  }, []);

  useEffect(() => {
    loadPrevYearData();
  }, [settings.year]);

  const loadPrevYearData = async () => {
    try {
      const prevYear = settings.year - 1;
      const [prevIncome, prevExpenses] = await Promise.all([
        incomeService.getSum(prevYear),
        expenseService.getSum(prevYear)
      ]);
      setPrevYearData({ income: prevIncome, expenses: prevExpenses });
    } catch (err) {
      logger.error('Error loading previous year data:', err);
    }
  };

  const calcTrend = (current, previous) => {
    if (!previous || previous === 0) return undefined;
    return ((current - previous) / previous) * 100;
  };

  const incomeTrend = prevYearData ? calcTrend(totalIncome, prevYearData.income) : undefined;
  const expensesTrend = prevYearData ? calcTrend(totalExpenses, prevYearData.expenses) : undefined;
  const prevProfit = prevYearData ? prevYearData.income - prevYearData.expenses : null;
  const profitTrend = prevProfit !== null ? calcTrend(profit, prevProfit) : undefined;

  const loadOverdueStats = async () => {
    try {
      const stats = await dunningService.getOverdueSummary();
      setOverdueStats(stats);
    } catch (err) {
      logger.error('Error loading overdue stats:', err);
    }
  };

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
      <StatCard
        icon={TrendingUp}
        title="Einnahmen"
        value={formatCurrency(totalIncome)}
        subtitle={`${income.length} ${income.length === 1 ? 'Buchung' : 'Buchungen'}`}
        color="green"
        trend={incomeTrend}
      />

      <StatCard
        icon={TrendingDown}
        title="Ausgaben"
        value={formatCurrency(totalExpenses)}
        subtitle={`${expenses.length} ${expenses.length === 1 ? 'Buchung' : 'Buchungen'}`}
        color="red"
        trend={expensesTrend}
      />

      <StatCard
        icon={DollarSign}
        title={profit >= 0 ? 'Gewinn' : 'Verlust'}
        value={formatCurrency(Math.abs(profit))}
        subtitle={profit >= 0 ? 'Aktueller Gewinn' : 'Aktueller Verlust'}
        color={profit >= 0 ? 'green' : 'red'}
        trend={profitTrend}
      />

      <StatCard
        icon={AlertCircle}
        title="Kleinunternehmer-Status"
        value={`${smallBusinessPercentage.toFixed(1)}%`}
        subtitle={`von ${formatCurrency(smallBusinessLimit)}`}
        color={smallBusinessPercentage > 80 ? 'orange' : 'blue'}
      />

      <StatCard
        icon={AlertTriangle}
        title="Offene Mahnungen"
        value={overdueStats ? `${overdueStats.overdueCount}` : '-'}
        subtitle={overdueStats ? `${overdueStats.dunnedCount} gemahnt` : 'Wird geladen...'}
        color={overdueStats?.overdueCount > 0 ? 'orange' : 'blue'}
      />
    </div>
  );
};

export default StatsGrid;
