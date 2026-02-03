/**
 * Generiert eine automatische Beleg-Nummer
 * @param {Array} expenses - Array aller Ausgaben
 * @returns {string} Beleg-Nummer (z.B. "R-042")
 */
export const generateReceiptNo = (expenses = []) => {
  if (expenses.length === 0) {
    return 'R-001';
  }

  // Finde die höchste Nummer
  const numbers = expenses
    .map(expense => {
      const match = expense.receiptNo?.match(/R-(\d+)/);
      return match ? parseInt(match[1], 10) : 0;
    })
    .filter(num => !isNaN(num));

  const maxNumber = Math.max(...numbers, 0);
  const nextNumber = maxNumber + 1;

  return `R-${String(nextNumber).padStart(3, '0')}`;
};
