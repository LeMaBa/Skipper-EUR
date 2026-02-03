import ExcelJS from 'exceljs'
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
export const exportToExcel = async (income, expenses, settings) => {
  const workbook = new ExcelJS.Workbook();

  const totalIncome = income.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);
  const totalExpenses = expenses.reduce((sum, item) => sum + (parseFloat(item.amount) || 0), 0);

  // Zusammenfassung Sheet
  const summarySheet = workbook.addWorksheet('Zusammenfassung');
  summarySheet.addRows([
    ['Skipper EÜR', settings.year],
    ['Exportiert am:', formatDate(new Date())],
    [],
    ['', 'Betrag'],
    ['Einnahmen', totalIncome],
    ['Ausgaben', totalExpenses],
    ['Gewinn/Verlust', totalIncome - totalExpenses]
  ]);

  // Einnahmen Sheet
  const incomeSheet = workbook.addWorksheet('Einnahmen');
  incomeSheet.addRow(['Datum', 'Auftraggeber', 'Törn/Anlass', 'Betrag']);
  income.forEach(item => {
    incomeSheet.addRow([
      formatDate(item.date),
      item.description,
      item.occasion,
      parseFloat(item.amount)
    ]);
  });
  incomeSheet.addRow(['', '', 'Summe:', totalIncome]);

  // Ausgaben Sheet
  const expensesSheet = workbook.addWorksheet('Ausgaben');
  expensesSheet.addRow(['Datum', 'Beschreibung', 'Kategorie', 'Beleg-Nr.', 'Betrag']);
  expenses.forEach(item => {
    expensesSheet.addRow([
      formatDate(item.date),
      item.description,
      item.category,
      item.receipt_no,
      parseFloat(item.amount)
    ]);
  });
  expensesSheet.addRow(['', '', '', 'Summe:', totalExpenses]);

  // Download
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `Skipper-EUR-${settings.year}.xlsx`;
  link.click();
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
