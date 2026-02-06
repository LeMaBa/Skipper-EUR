import { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer } from 'recharts';
import { useApp } from '../../context/AppContext';
import { invoiceService } from '../../services/invoiceService';
import { formatCurrency } from '../../utils/formatCurrency';
import { getMonthName } from '../../utils/formatDate';
import logger from '../../utils/logger';

const CashflowForecast = () => {
  const { income, expenses, settings } = useApp();
  const [openInvoices, setOpenInvoices] = useState([]);

  const currentMonth = new Date().getMonth();

  useEffect(() => {
    loadOpenInvoices();
  }, [settings.year]);

  const loadOpenInvoices = async () => {
    try {
      const invoices = await invoiceService.getAll(settings.year);
      setOpenInvoices(invoices.filter(inv => inv.status === 'sent' || inv.status === 'overdue'));
    } catch (err) {
      logger.error('Error loading open invoices:', err);
    }
  };

  // Berechne Durchschnitt der letzten 3 abgeschlossenen Monate für Ausgaben-Prognose
  const getAvgExpenses = () => {
    const completedMonths = [];
    for (let m = currentMonth - 1; m >= 0 && completedMonths.length < 3; m--) {
      const monthExpenses = expenses
        .filter(item => new Date(item.date).getMonth() === m)
        .reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
      if (monthExpenses > 0) completedMonths.push(monthExpenses);
    }
    if (completedMonths.length === 0) return 0;
    return completedMonths.reduce((sum, v) => sum + v, 0) / completedMonths.length;
  };

  const avgExpenses = getAvgExpenses();

  // Erwartete Einnahmen aus offenen Rechnungen pro Monat
  const getExpectedIncome = (monthIndex) => {
    return openInvoices
      .filter(inv => {
        const dueMonth = new Date(inv.due_date).getMonth();
        return dueMonth === monthIndex;
      })
      .reduce((sum, inv) => sum + (parseFloat(inv.total_amount) || 0), 0);
  };

  // Daten aufbauen
  const chartData = (() => {
    let cumulative = 0;
    const data = [];

    // Ist-Daten: Monate 0 bis currentMonth
    for (let m = 0; m <= currentMonth; m++) {
      const monthIncome = income
        .filter(item => new Date(item.date).getMonth() === m)
        .reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
      const monthExpenses = expenses
        .filter(item => new Date(item.date).getMonth() === m)
        .reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);

      cumulative += monthIncome - monthExpenses;
      data.push({
        month: getMonthName(m).substring(0, 3),
        Ist: cumulative,
        Prognose: m === currentMonth ? cumulative : null
      });
    }

    // Prognose: nächste 3 Monate (oder bis Dezember)
    let forecastCum = cumulative;
    const forecastEnd = Math.min(currentMonth + 3, 11);
    for (let m = currentMonth + 1; m <= forecastEnd; m++) {
      const expectedIncome = getExpectedIncome(m);
      forecastCum += expectedIncome - avgExpenses;
      data.push({
        month: getMonthName(m).substring(0, 3),
        Ist: null,
        Prognose: forecastCum
      });
    }

    return data;
  })();

  const hasData = income.length > 0 || expenses.length > 0;

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white dark:bg-gray-800 px-3 py-2 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700">
          <p className="font-semibold text-gray-900 dark:text-white mb-1">{label}</p>
          {payload.map((entry, index) => (
            entry.value !== null && (
              <p key={index} className="text-sm" style={{ color: entry.color }}>
                {entry.name}: {formatCurrency(entry.value)}
              </p>
            )
          ))}
        </div>
      );
    }
    return null;
  };

  const currentMonthLabel = getMonthName(currentMonth).substring(0, 3);

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Cashflow-Prognose</h3>
      {!hasData ? (
        <div className="flex items-center justify-center h-[300px] text-gray-500 dark:text-gray-400">
          Keine Daten vorhanden
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" className="dark:opacity-50" />
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#6B7280' }} />
            <YAxis
              tick={{ fontSize: 12, fill: '#6B7280' }}
              tickFormatter={(value) => `${value.toLocaleString('de-DE')}€`}
            />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine x={currentMonthLabel} stroke="#9CA3AF" strokeDasharray="3 3" label={{ value: 'Heute', fill: '#6B7280', fontSize: 12 }} />
            <Area
              type="monotone"
              dataKey="Ist"
              stroke="#10B981"
              fill="#10B981"
              fillOpacity={0.15}
              connectNulls={false}
            />
            <Area
              type="monotone"
              dataKey="Prognose"
              stroke="#3B82F6"
              fill="#3B82F6"
              fillOpacity={0.1}
              strokeDasharray="5 5"
              connectNulls={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </div>
  );
};

export default CashflowForecast;
