import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useApp } from '../../context/AppContext';
import { formatCurrency } from '../../utils/formatCurrency';
import { getMonthName } from '../../utils/formatDate';

const MonthlyBarChart = () => {
  const { income, expenses } = useApp();

  // Berechne monatliche Daten
  const monthlyData = Array.from({ length: 12 }, (_, index) => {
    const month = index;
    const monthName = getMonthName(month);

    const monthlyIncome = income
      .filter(item => new Date(item.date).getMonth() === month)
      .reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);

    const monthlyExpenses = expenses
      .filter(item => new Date(item.date).getMonth() === month)
      .reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);

    return {
      month: monthName.substring(0, 3),
      Einnahmen: monthlyIncome,
      Ausgaben: monthlyExpenses
    };
  });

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
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Monatlicher Verlauf</h3>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={monthlyData}>
          <CartesianGrid strokeDasharray="3 3" stroke="#374151" className="dark:opacity-50" />
          <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#6B7280' }} />
          <YAxis
            tick={{ fontSize: 12, fill: '#6B7280' }}
            tickFormatter={(value) => `${value.toLocaleString('de-DE')}€`}
          />
          <Tooltip content={<CustomTooltip />} />
          <Legend />
          <Bar dataKey="Einnahmen" fill="#10B981" radius={[4, 4, 0, 0]} />
          <Bar dataKey="Ausgaben" fill="#EF4444" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default MonthlyBarChart;
