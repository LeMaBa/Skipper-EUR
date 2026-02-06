import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useApp } from '../../context/AppContext';
import { formatCurrency } from '../../utils/formatCurrency';
import { getMonthName } from '../../utils/formatDate';

const RevenueChart = () => {
  const { income, expenses } = useApp();

  // Berechne kumulative monatliche Daten
  const monthlyData = (() => {
    let cumIncome = 0;
    let cumExpenses = 0;

    return Array.from({ length: 12 }, (_, index) => {
      const monthIncome = income
        .filter(item => new Date(item.date).getMonth() === index)
        .reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);

      const monthExpenses = expenses
        .filter(item => new Date(item.date).getMonth() === index)
        .reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);

      cumIncome += monthIncome;
      cumExpenses += monthExpenses;

      return {
        month: getMonthName(index).substring(0, 3),
        Einnahmen: cumIncome,
        Ausgaben: cumExpenses,
        Gewinn: cumIncome - cumExpenses
      };
    });
  })();

  const hasData = income.length > 0 || expenses.length > 0;

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-gray-800 px-3 py-2 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700">
          <p className="font-semibold text-gray-900 dark:text-white mb-1">{label}</p>
          {payload.map((entry, index) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: {formatCurrency(entry.value)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Kumulierter Umsatz & Gewinn</h3>
      {!hasData ? (
        <div className="flex items-center justify-center h-[300px] text-gray-500 dark:text-gray-400">
          Keine Daten vorhanden
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={monthlyData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" className="dark:opacity-50" />
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#6B7280' }} />
            <YAxis
              tick={{ fontSize: 12, fill: '#6B7280' }}
              tickFormatter={(value) => `${value.toLocaleString('de-DE')}€`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Legend />
            <Area type="monotone" dataKey="Einnahmen" stroke="#10B981" fill="#10B981" fillOpacity={0.15} />
            <Area type="monotone" dataKey="Ausgaben" stroke="#EF4444" fill="#EF4444" fillOpacity={0.15} />
            <Area type="monotone" dataKey="Gewinn" stroke="#3B82F6" fill="#3B82F6" fillOpacity={0.15} />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};

export default RevenueChart;
