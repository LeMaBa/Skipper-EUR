import { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { invoiceService } from '../../services/invoiceService';
import { formatCurrency } from '../../utils/formatCurrency';
import logger from '../../utils/logger';

const TopCustomers = () => {
  const { settings } = useApp();
  const [topCustomers, setTopCustomers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTopCustomers();
  }, [settings.year]);

  const loadTopCustomers = async () => {
    try {
      setLoading(true);
      const invoices = await invoiceService.getAll(settings.year);

      // Nur bezahlte und versendete Rechnungen
      const relevant = invoices.filter(inv => inv.status === 'paid' || inv.status === 'sent');

      // Nach Kunde gruppieren
      const customerMap = {};
      relevant.forEach(inv => {
        const customerId = inv.customer_id;
        if (!customerId) return;

        if (!customerMap[customerId]) {
          customerMap[customerId] = {
            name: inv.customer?.company || inv.customer?.name || 'Unbekannt',
            revenue: 0,
            count: 0
          };
        }
        customerMap[customerId].revenue += parseFloat(inv.total_amount) || 0;
        customerMap[customerId].count += 1;
      });

      // Sortieren und Top 5
      const sorted = Object.values(customerMap)
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 5);

      setTopCustomers(sorted);
    } catch (err) {
      logger.error('Error loading top customers:', err);
    } finally {
      setLoading(false);
    }
  };

  const maxRevenue = topCustomers.length > 0 ? topCustomers[0].revenue : 0;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Top 5 Kunden</h3>
      {loading ? (
        <div className="flex items-center justify-center h-[300px] text-gray-500 dark:text-gray-400">
          Wird geladen...
        </div>
      ) : topCustomers.length === 0 ? (
        <div className="flex items-center justify-center h-[300px] text-gray-500 dark:text-gray-400">
          Noch keine Rechnungen vorhanden
        </div>
      ) : (
        <div className="space-y-4">
          {topCustomers.map((customer, index) => (
            <div key={index} className="flex items-center gap-3">
              <span className="text-sm font-bold text-gray-400 dark:text-gray-500 w-5 text-right">
                {index + 1}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-medium text-gray-900 dark:text-white truncate">
                    {customer.name}
                  </span>
                  <div className="flex items-center gap-3 ml-2 shrink-0">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {customer.count} {customer.count === 1 ? 'Rechnung' : 'Rechnungen'}
                    </span>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">
                      {formatCurrency(customer.revenue)}
                    </span>
                  </div>
                </div>
                <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                  <div
                    className="bg-blue-500 h-2 rounded-full transition-all"
                    style={{ width: `${maxRevenue > 0 ? (customer.revenue / maxRevenue) * 100 : 0}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TopCustomers;
