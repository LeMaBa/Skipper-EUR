import { formatCurrency } from '../../utils/formatCurrency';

const IncomeSummary = ({ income }) => {
  const total = income.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
  const count = income.length;

  return (
    <div className="bg-success bg-opacity-10 border border-success border-opacity-30 rounded-lg p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600">Gesamt ({count} {count === 1 ? 'Buchung' : 'Buchungen'})</p>
          <p className="text-2xl font-bold text-success">{formatCurrency(total)}</p>
        </div>
      </div>
    </div>
  );
};

export default IncomeSummary;
