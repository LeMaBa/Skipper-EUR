import pdfMake from 'pdfmake/build/pdfmake'
import * as pdfFonts from 'pdfmake/build/vfs_fonts'
import { formatDate } from '../utils/formatDate'
import { formatCurrency } from '../utils/formatCurrency'

// Initialize vfs (virtual file system) for fonts
if (pdfFonts.pdfMake?.vfs) {
  pdfMake.vfs = pdfFonts.pdfMake.vfs
} else {
  pdfMake.vfs = pdfFonts
}

export const pdfExportService = {
  /**
   * Generiert ein EÜR PDF
   */
  generateEURReport(income, expenses, settings, stats) {
    const docDefinition = {
      info: {
        title: `Einnahmen-Überschuss-Rechnung ${settings.year}`,
        author: settings.name || 'Skipper-Gewerbe',
        subject: 'EÜR Skipper-Gewerbe'
      },

      pageSize: 'A4',
      pageMargins: [40, 60, 40, 60],

      header: (currentPage, pageCount) => ({
        text: `Seite ${currentPage} von ${pageCount}`,
        alignment: 'right',
        margin: [0, 20, 40, 0],
        fontSize: 9,
        color: '#666'
      }),

      footer: (currentPage) => ({
        text: `Erstellt am ${formatDate(new Date())}`,
        alignment: 'center',
        margin: [0, 20, 0, 0],
        fontSize: 9,
        color: '#666'
      }),

      content: [
        // Titel
        {
          text: `Einnahmen-Überschuss-Rechnung ${settings.year}`,
          style: 'header',
          margin: [0, 0, 0, 20]
        },

        // Persönliche Daten
        {
          text: [
            { text: 'Name: ', bold: true },
            `${settings.name || 'Nicht angegeben'}\n`,
            { text: 'Steuernummer: ', bold: true },
            `${settings.tax_number || 'Nicht angegeben'}\n`,
            { text: 'Geschäftsjahr: ', bold: true },
            `${settings.year}`
          ],
          margin: [0, 0, 0, 20]
        },

        // Zusammenfassung
        {
          text: 'Zusammenfassung',
          style: 'subheader',
          margin: [0, 20, 0, 10]
        },
        {
          table: {
            widths: ['*', 'auto'],
            body: [
              [
                { text: 'Einnahmen', bold: true },
                { text: formatCurrency(stats.income), alignment: 'right', color: '#10B981' }
              ],
              [
                { text: 'Ausgaben', bold: true },
                { text: formatCurrency(stats.expenses), alignment: 'right', color: '#EF4444' }
              ],
              [
                { text: 'Gewinn/Verlust', bold: true, fontSize: 12 },
                {
                  text: formatCurrency(stats.profit),
                  alignment: 'right',
                  bold: true,
                  fontSize: 12,
                  color: stats.profit >= 0 ? '#10B981' : '#EF4444'
                }
              ]
            ]
          },
          layout: {
            hLineWidth: (i) => i === 2 ? 2 : 0.5,
            vLineWidth: () => 0
          },
          margin: [0, 0, 0, 20]
        },

        // Einnahmen-Tabelle
        {
          text: `Einnahmen (${income.length} Buchungen)`,
          style: 'subheader',
          margin: [0, 20, 0, 10],
          pageBreak: income.length > 0 ? 'before' : undefined
        },
        income.length > 0 ? {
          table: {
            headerRows: 1,
            widths: ['auto', '*', '*', 'auto'],
            body: [
              [
                { text: 'Datum', bold: true },
                { text: 'Auftraggeber', bold: true },
                { text: 'Törn/Anlass', bold: true },
                { text: 'Betrag', bold: true, alignment: 'right' }
              ],
              ...income
                .sort((a, b) => new Date(a.date) - new Date(b.date))
                .map(item => [
                  formatDate(item.date),
                  item.description,
                  item.occasion,
                  { text: formatCurrency(item.amount), alignment: 'right' }
                ]),
              [
                { text: 'Summe', bold: true, colSpan: 3 },
                {},
                {},
                {
                  text: formatCurrency(stats.income),
                  alignment: 'right',
                  bold: true,
                  fillColor: '#EFF6FF'
                }
              ]
            ]
          },
          layout: {
            hLineWidth: (i, node) => i === 0 || i === node.table.body.length ? 1 : 0.5,
            vLineWidth: () => 0.5,
            fillColor: (i) => i === 0 ? '#F3F4F6' : null
          }
        } : { text: 'Keine Einnahmen vorhanden.', italics: true, color: '#666' },

        // Ausgaben-Tabelle
        {
          text: `Ausgaben (${expenses.length} Buchungen)`,
          style: 'subheader',
          margin: [0, 30, 0, 10],
          pageBreak: expenses.length > 0 ? 'before' : undefined
        },
        expenses.length > 0 ? {
          table: {
            headerRows: 1,
            widths: ['auto', '*', 'auto', 'auto', 'auto'],
            body: [
              [
                { text: 'Datum', bold: true },
                { text: 'Beschreibung', bold: true },
                { text: 'Kategorie', bold: true },
                { text: 'Beleg-Nr.', bold: true },
                { text: 'Betrag', bold: true, alignment: 'right' }
              ],
              ...expenses
                .sort((a, b) => new Date(a.date) - new Date(b.date))
                .map(item => [
                  formatDate(item.date),
                  item.description,
                  item.category,
                  item.receipt_no,
                  { text: formatCurrency(item.amount), alignment: 'right' }
                ]),
              [
                { text: 'Summe', bold: true, colSpan: 4 },
                {},
                {},
                {},
                {
                  text: formatCurrency(stats.expenses),
                  alignment: 'right',
                  bold: true,
                  fillColor: '#FEF2F2'
                }
              ]
            ]
          },
          layout: {
            hLineWidth: (i, node) => i === 0 || i === node.table.body.length ? 1 : 0.5,
            vLineWidth: () => 0.5,
            fillColor: (i) => i === 0 ? '#F3F4F6' : null
          }
        } : { text: 'Keine Ausgaben vorhanden.', italics: true, color: '#666' },

        // Ausgaben nach Kategorie
        expenses.length > 0 ? {
          text: 'Ausgaben nach Kategorie',
          style: 'subheader',
          margin: [0, 30, 0, 10]
        } : {},
        expenses.length > 0 ? {
          table: {
            widths: ['*', 'auto'],
            body: this.getExpensesByCategory(expenses)
          },
          layout: {
            hLineWidth: () => 0.5,
            vLineWidth: () => 0
          }
        } : {}
      ],

      styles: {
        header: {
          fontSize: 18,
          bold: true,
          color: '#1F2937'
        },
        subheader: {
          fontSize: 14,
          bold: true,
          color: '#374151'
        }
      },

      defaultStyle: {
        fontSize: 10,
        color: '#1F2937'
      }
    }

    return pdfMake.createPdf(docDefinition)
  },

  /**
   * Ausgaben nach Kategorie gruppieren
   */
  getExpensesByCategory(expenses) {
    const grouped = {}

    expenses.forEach(expense => {
      if (!grouped[expense.category]) {
        grouped[expense.category] = 0
      }
      grouped[expense.category] += parseFloat(expense.amount)
    })

    const rows = Object.entries(grouped)
      .sort((a, b) => b[1] - a[1])
      .map(([category, amount]) => [
        category,
        { text: formatCurrency(amount), alignment: 'right' }
      ])

    rows.push([
      { text: 'Gesamt', bold: true },
      {
        text: formatCurrency(Object.values(grouped).reduce((sum, val) => sum + val, 0)),
        alignment: 'right',
        bold: true,
        fillColor: '#FEF2F2'
      }
    ])

    return rows
  },

  /**
   * PDF herunterladen
   */
  async downloadPDF(income, expenses, settings, stats) {
    const pdf = this.generateEURReport(income, expenses, settings, stats)
    const filename = `EUR_${settings.name?.replace(/\s+/g, '_') || 'Skipper'}_${settings.year}.pdf`

    pdf.download(filename)
  },

  /**
   * PDF in neuem Tab öffnen
   */
  async openPDF(income, expenses, settings, stats) {
    const pdf = this.generateEURReport(income, expenses, settings, stats)
    pdf.open()
  }
}
