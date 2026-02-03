import { TrendingUp, TrendingDown, DollarSign, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { formatCurrency } from '../../utils/formatCurrency';
import StatCard from './StatCard';

const StatsGrid = () => {
  const { income, expenses, getTotalIncome, getTotalExpenses, getProfit, settings } = useApp();

  const totalIncome = getTotalIncome();
  const totalExpenses = getTotalExpenses();
  const profit = getProfit();
  const smallBusinessLimit = settings?.small_business_limit || 100000;
  const smallBusinessPercentage = (totalIncome / smallBusinessLimit) * 100;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        icon={TrendingUp}
        title="Einnahmen"
        value={formatCurrency(totalIncome)}
        subtitle={`${income.length} ${income.length === 1 ? 'Buchung' : 'Buchungen'}`}
        color="green"
      />

      <StatCard
        icon={TrendingDown}
        title="Ausgaben"
        value={formatCurrency(totalExpenses)}
        subtitle={`${expenses.length} ${expenses.length === 1 ? 'Buchung' : 'Buchungen'}`}
        color="red"
      />

      <StatCard
        icon={DollarSign}
        title={profit >= 0 ? 'Gewinn' : 'Verlust'}
        value={formatCurrency(Math.abs(profit))}
        subtitle={profit >= 0 ? 'Aktueller Gewinn' : 'Aktueller Verlust'}
        color={profit >= 0 ? 'green' : 'red'}
      />

      <StatCard
        icon={AlertCircle}
        title="Kleinunternehmer-Status"
        value={`${smallBusinessPercentage.toFixed(1)}%`}
        subtitle={`von ${formatCurrency(smallBusinessLimit)}`}
        color={smallBusinessPercentage > 80 ? 'orange' : 'blue'}
      />
    </div>
  );
};

export default StatsGrid;
