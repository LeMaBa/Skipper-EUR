import * as XLSX from 'xlsx'
import { formatDate } from '../utils/formatDate'
import { formatCurrency } from '../utils/formatCurrency'
import { pdfExportService } from './pdfExportService'

/**
 * Exportiert Daten als CSV
 */
export const exportToCSV = (income, expenses, settings) => {
  const lines = [];

  // Header
  lines.push(`Skipper EÜR - ${settings.year}`);
  lines.push(`Exportiert am: ${formatDate(new Date())}`);
  lines.push('');

  // Einnahmen
  lines.push('EINNAHMEN');
  lines.push('Datum;Auftraggeber;Törn/Anlass;Betrag');

  income.forEach(item => {
    lines.push(
      `${formatDate(item.date)};${item.description};${item.occasion};${item.amount.toFixed(2)}`
    );
  });

  const totalIncome = income.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
  lines.push(`;;;Summe: ${totalIncome.toFixed(2)}`);
  lines.push('');

  // Ausgaben
  lines.push('AUSGABEN');
  lines.push('Datum;Beschreibung;Kategorie;Beleg-Nr.;Betrag');

  expenses.forEach(item => {
    lines.push(
      `${formatDate(item.date)};${item.description};${item.category};${item.receipt_no};${item.amount.toFixed(2)}`
    );
  });

  const totalExpenses = expenses.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
  lines.push(`;;;;Summe: ${totalExpenses.toFixed(2)}`);
  lines.push('');

  // Zusammenfassung
  lines.push('ZUSAMMENFASSUNG');
  lines.push(`Einnahmen;${totalIncome.toFixed(2)}`);
  lines.push(`Ausgaben;${totalExpenses.toFixed(2)}`);
  lines.push(`Gewinn/Verlust;${(totalIncome - totalExpenses).toFixed(2)}`);

  // Download
  const csvContent = '\uFEFF' + lines.join('\n'); // UTF-8 BOM
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `Skipper-EUR-${settings.year}.csv`;
  link.click();
};

/**
 * Exportiert Daten als Excel
 */
export const exportToExcel = (income, expenses, settings) => {
  const workbook = XLSX.utils.book_new();

  // Zusammenfassung Sheet
  const summaryData = [
    ['Skipper EÜR', settings.year],
    ['Exportiert am:', formatDate(new Date())],
    [],
    ['', 'Betrag'],
    ['Einnahmen', income.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0)],
    ['Ausgaben', expenses.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0)],
    ['Gewinn/Verlust', income.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0) - expenses.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0)]
  ];
  const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Zusammenfassung');

  // Einnahmen Sheet
  const incomeData = [
    ['Datum', 'Auftraggeber', 'Törn/Anlass', 'Betrag']
  ];
  income.forEach(item => {
    incomeData.push([
      formatDate(item.date),
      item.description,
      item.occasion,
      parseFloat(item.amount)
    ]);
  });
  incomeData.push([
    '', '', 'Summe:',
    income.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0)
  ]);
  const incomeSheet = XLSX.utils.aoa_to_sheet(incomeData);
  XLSX.utils.book_append_sheet(workbook, incomeSheet, 'Einnahmen');

  // Ausgaben Sheet
  const expensesData = [
    ['Datum', 'Beschreibung', 'Kategorie', 'Beleg-Nr.', 'Betrag']
  ];
  expenses.forEach(item => {
    expensesData.push([
      formatDate(item.date),
      item.description,
      item.category,
      item.receipt_no,
      parseFloat(item.amount)
    ]);
  });
  expensesData.push([
    '', '', '', 'Summe:',
    expenses.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0)
  ]);
  const expensesSheet = XLSX.utils.aoa_to_sheet(expensesData);
  XLSX.utils.book_append_sheet(workbook, expensesSheet, 'Ausgaben');

  // Download
  XLSX.writeFile(workbook, `Skipper-EUR-${settings.year}.xlsx`);
};

/**
 * Exportiert Daten als PDF
 */
export const exportToPDF = async (income, expenses, settings, stats) => {
  await pdfExportService.downloadPDF(income, expenses, settings, stats)
}

/**
 * Helper: Datei herunterladen
 */
const downloadFile = (content, filename, mimeType) => {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

/**
 * Vollständiges Daten-Backup (alle Tabellen als separate Dateien)
 */
export const exportAllData = (income, expenses, settings) => {
  // CSV für Einnahmen
  const incomeLines = ['Datum;Auftraggeber;Törn/Anlass;Betrag']
  income.forEach(item => {
    incomeLines.push(
      `${formatDate(item.date)};${item.description};${item.occasion};${item.amount.toFixed(2)}`
    )
  })
  const incomeCSV = '\uFEFF' + incomeLines.join('\n')
  downloadFile(incomeCSV, `backup_einnahmen_${settings.year}.csv`, 'text/csv;charset=utf-8;')

  // CSV für Ausgaben
  const expensesLines = ['Datum;Beschreibung;Kategorie;Beleg-Nr.;Betrag']
  expenses.forEach(item => {
    expensesLines.push(
      `${formatDate(item.date)};${item.description};${item.category};${item.receipt_no};${item.amount.toFixed(2)}`
    )
  })
  const expensesCSV = '\uFEFF' + expensesLines.join('\n')
  downloadFile(expensesCSV, `backup_ausgaben_${settings.year}.csv`, 'text/csv;charset=utf-8;')

  // Settings als JSON
  const settingsJSON = JSON.stringify(settings, null, 2)
  downloadFile(settingsJSON, `backup_einstellungen_${settings.year}.json`, 'application/json')

  return {
    success: true,
    message: '3 Backup-Dateien wurden heruntergeladen'
  }
}
