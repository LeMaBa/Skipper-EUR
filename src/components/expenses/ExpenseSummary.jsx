import { formatCurrency } from '../../utils/formatCurrency';

const ExpenseSummary = ({ expenses }) => {
  const total = expenses.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
  const count = expenses.length;

  return (
    <div className="bg-danger bg-opacity-10 border border-danger border-opacity-30 rounded-lg p-4">
      <div className="flex items-center justify-between">
        <div>
gut          <p className="text-sm text-gray-600 dark:text-gray-400">Gesamt ({count} {count === 1 ? 'Buchung' : 'Buchungen'})</p>
          <p className="text-2xl font-bold text-danger">{formatCurrency(total)}</p>
        </div>
      </div>
    </div>
  );
};

export default ExpenseSummary;
