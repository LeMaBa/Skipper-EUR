/**
 * Formatiert ein Datum im deutschen Format
 * @param {string|Date} date - Datum
 * @returns {string} Formatiertes Datum (TT.MM.JJJJ)
 */
export const formatDate = (date) => {
  if (!date) return '';
  const d = new Date(date);

  // Fallback für manuelle Formatierung
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();

  return `${day}.${month}.${year}`;
};

/**
 * Formatiert ein Datum für Input-Felder (YYYY-MM-DD)
 * @param {string|Date} date - Datum
 * @returns {string} Formatiertes Datum (YYYY-MM-DD)
 */
export const formatDateForInput = (date) => {
  if (!date) return '';
  const d = new Date(date);
  return d.toISOString().split('T')[0];
};

/**
 * Gibt den Monatsnamen zurück
 * @param {number} month - Monat (0-11)
 * @returns {string} Monatsname (z.B. "Januar")
 */
export const getMonthName = (month) => {
  const months = [
    'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
    'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'
  ];
  return months[month];
};
