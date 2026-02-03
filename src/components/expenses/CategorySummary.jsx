import { CATEGORIES, CATEGORY_COLORS } from '../../utils/constants';
import { formatCurrency } from '../../utils/formatCurrency';

const CategorySummary = ({ expenses }) => {
  // Berechne Summen pro Kategorie
  const categorySums = Object.values(CATEGORIES).map(category => {
    const sum = expenses
      .filter(expense => expense.category === category)
      .reduce((total, expense) => total + (parseFloat(expense.amount) || 0), 0);
    return { category, sum };
  }).filter(item => item.sum > 0);

  const totalExpenses = expenses.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);

  if (categorySums.length === 0) return null;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-5">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Ausgaben nach Kategorie</h3>
      <div className="space-y-3">
        {categorySums.map(({ category, sum }) => {
          const percentage = totalExpenses > 0 ? (sum / totalExpenses) * 100 : 0;
          const color = CATEGORY_COLORS[category];

          return (
            <div key={category}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{category}</span>
                <span className="text-sm font-semibold text-gray-900 dark:text-white">{formatCurrency(sum)}</span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                <div
                  className="h-2 rounded-full transition-all"
                  style={{
                    width: `${percentage}%`,
                    backgroundColor: color
                  }}
                />
              </div>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{percentage.toFixed(1)}% der Gesamtausgaben</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CategorySummary;
