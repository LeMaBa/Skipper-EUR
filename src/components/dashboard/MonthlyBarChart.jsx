import { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { useApp } from '../../context/AppContext';
import { incomeService } from '../../services/incomeService';
import { expenseService } from '../../services/expenseService';
import { formatCurrency } from '../../utils/formatCurrency';
import { getMonthName } from '../../utils/formatDate';
import logger from '../../utils/logger';

const MonthlyBarChart = () => {
  const { income, expenses, settings } = useApp();
  const [showPrevYear, setShowPrevYear] = useState(false);
  const [prevYearData, setPrevYearData] = useState(null);

  useEffect(() => {
    if (showPrevYear && !prevYearData) {
      loadPrevYearData();
    }
  }, [showPrevYear]);

  const loadPrevYearData = async () => {
    try {
      const prevYear = settings.year - 1;
      const [prevIncome, prevExpenses] = await Promise.all([
        incomeService.getAll(prevYear),
        expenseService.getAll(prevYear)
      ]);
      setPrevYearData({ income: prevIncome, expenses: prevExpenses });
    } catch (err) {
      logger.error('Error loading previous year data:', err);
    }
  };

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

    const entry = {
      month: monthName.substring(0, 3),
      Einnahmen: monthlyIncome,
      Ausgaben: monthlyExpenses
    };

    if (showPrevYear && prevYearData) {
      entry.EinnahmenVJ = prevYearData.income
        .filter(item => new Date(item.date).getMonth() === month)
        .reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);

      entry.AusgabenVJ = prevYearData.expenses
        .filter(item => new Date(item.date).getMonth() === month)
        .reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
    }

    return entry;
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
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Monatlicher Verlauf</h3>
        <label className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400 cursor-pointer">
          <input
            type="checkbox"
            checked={showPrevYear}
            onChange={(e) => setShowPrevYear(e.target.checked)}
            className="rounded border-gray-300 dark:border-gray-600 text-blue-600 focus:ring-blue-500"
          />
          Vorjahr anzeigen
        </label>
      </div>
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
          {showPrevYear && prevYearData && (
            <>
              <Bar dataKey="EinnahmenVJ" name={`Einnahmen ${settings.year - 1}`} fill="#10B981" fillOpacity={0.25} radius={[4, 4, 0, 0]} />
              <Bar dataKey="AusgabenVJ" name={`Ausgaben ${settings.year - 1}`} fill="#EF4444" fillOpacity={0.25} radius={[4, 4, 0, 0]} />
            </>
          )}
          <Bar dataKey="Einnahmen" fill="#10B981" radius={[4, 4, 0, 0]} />
          <Bar dataKey="Ausgaben" fill="#EF4444" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default MonthlyBarChart;
