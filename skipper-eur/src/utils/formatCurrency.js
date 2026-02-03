/**
 * Formatiert einen Betrag als Euro-Währung
 * @param {number} amount - Betrag in Euro
 * @returns {string} Formatierter Betrag (z.B. "1.234,56 €")
 */
export const formatCurrency = (amount) => {
  return new Intl.NumberFormat('de-DE', {
    style: 'currency',
    currency: 'EUR'
  }).format(amount);
};

/**
 * Parst einen formatierten Euro-Betrag zurück zu einer Zahl
 * @param {string} formatted - Formatierter Betrag
 * @returns {number} Betrag als Zahl
 */
export const parseCurrency = (formatted) => {
  if (!formatted) return 0;
  const cleaned = formatted.replace(/[^\d,-]/g, '').replace(',', '.');
  return parseFloat(cleaned) || 0;
};
