import pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';
import { formatDate } from '../utils/formatDate';
import { formatCurrency } from '../utils/formatCurrency';
import { pdfService } from './pdfService';
import { templateService } from './templateService';
import logger from '../utils/logger';
import { config } from '../lib/config';

const USE_BACKEND_PDF = config.USE_BACKEND_PDF;

// Fonts korrekt setzen
if (pdfFonts && pdfFonts.pdfMake && pdfFonts.pdfMake.vfs) {
  pdfMake.vfs = pdfFonts.pdfMake.vfs;
} else if (pdfFonts.default && pdfFonts.default.pdfMake) {
  pdfMake.vfs = pdfFonts.default.pdfMake.vfs;
}

export const quotePdfService = {
  generateQuote(quote, settings) {
    logger.debug('generateQuote called', { quoteNumber: quote.quote_number });

    const customer = quote.customer || {};
    const items = Array.isArray(quote.items) ? quote.items : [];

    const docDefinition = {
      info: {
        title: `Angebot ${quote.quote_number}`,
        author: settings.name || 'Skipper EÜR',
        subject: `Angebot ${quote.quote_number}`,
      },

      pageSize: 'A4',
      pageMargins: [50, 60, 50, 80],

      footer: (currentPage, pageCount) => {
        const footerColumns = [];

        const addressLines = [];
        if (settings.name) addressLines.push(settings.name);
        if (settings.address) addressLines.push(settings.address);
        if (settings.postal_code || settings.city) {
          addressLines.push(`${settings.postal_code || ''} ${settings.city || ''}`.trim());
        }

        footerColumns.push({
          width: '*',
          stack: [
            { text: 'KONTAKT', fontSize: 7, bold: true, color: '#333', margin: [0, 0, 0, 3] },
            { text: addressLines.join('\n'), fontSize: 7, color: '#666' },
          ],
          margin: [50, 0, 10, 0],
        });

        const contactLines = [];
        if (settings.phone) contactLines.push(`Tel: ${settings.phone}`);
        if (settings.email) contactLines.push(`E-Mail: ${settings.email}`);
        if (settings.website) contactLines.push(`Website: ${settings.website}`);

        if (contactLines.length > 0) {
          footerColumns.push({
            width: '*',
            stack: [
              { text: contactLines.join('\n'), fontSize: 7, color: '#666', margin: [0, 13, 0, 0] },
            ],
            margin: [10, 0, 10, 0],
          });
        }

        const bankLines = [];
        if (settings.bank_name) bankLines.push(settings.bank_name);
        if (settings.iban) bankLines.push(`IBAN: ${settings.iban}`);
        if (settings.bic) bankLines.push(`BIC: ${settings.bic}`);

        if (bankLines.length > 0) {
          footerColumns.push({
            width: '*',
            stack: [
              {
                text: 'BANKVERBINDUNG',
                fontSize: 7,
                bold: true,
                color: '#333',
                margin: [0, 0, 0, 3],
              },
              { text: bankLines.join('\n'), fontSize: 7, color: '#666' },
              {
                text: `Seite ${currentPage} von ${pageCount}`,
                alignment: 'right',
                fontSize: 7,
                color: '#999',
                margin: [0, 8, 0, 0],
              },
            ],
            margin: [10, 0, 50, 0],
          });
        } else {
          footerColumns[footerColumns.length - 1].stack.push({
            text: `Seite ${currentPage} von ${pageCount}`,
            alignment: 'right',
            fontSize: 7,
            color: '#999',
            margin: [0, 8, 0, 0],
          });
        }

        return { columns: footerColumns, margin: [0, 20, 0, 10] };
      },

      content: [
        // Header
        {
          columns: [
            {
              width: '50%',
              stack: [
                { text: settings.name || 'Ihr Unternehmen', style: 'sender', margin: [0, 0, 0, 5] },
                {
                  text: [
                    settings.address || '',
                    settings.city ? `\n${settings.postal_code || ''} ${settings.city}` : '',
                    settings.country && settings.country !== 'Deutschland'
                      ? `\n${settings.country}`
                      : '',
                  ]
                    .filter(Boolean)
                    .join(''),
                  fontSize: 9,
                  color: '#666',
                },
              ],
            },
            { width: '20%', stack: [] },
            {
              width: '30%',
              stack: [
                {
                  text: 'ANGEBOT',
                  style: 'header',
                  alignment: 'right',
                  margin: [0, 0, 0, 10],
                  color: '#999',
                },
                {
                  table: {
                    widths: ['auto', '*'],
                    body: [
                      [
                        { text: 'Angebots-Nr.:', bold: true, fontSize: 9 },
                        { text: quote.quote_number, alignment: 'right', fontSize: 9 },
                      ],
                      [
                        { text: 'Datum:', bold: true, fontSize: 9 },
                        { text: formatDate(quote.quote_date), alignment: 'right', fontSize: 9 },
                      ],
                      [
                        { text: 'Gültig bis:', bold: true, fontSize: 9 },
                        { text: formatDate(quote.validity_date), alignment: 'right', fontSize: 9 },
                      ],
                    ],
                  },
                  layout: 'noBorders',
                },
              ],
            },
          ],
          margin: [0, 0, 0, 40],
        },

        // Kundenadresse
        {
          stack: [
            {
              columns: [
                { text: 'Angebot an:', fontSize: 9, color: '#666' },
                customer.customer_number
                  ? {
                      text: customer.customer_number,
                      fontSize: 8,
                      color: '#999',
                      alignment: 'right',
                    }
                  : {},
              ],
              margin: [0, 0, 0, 5],
            },
            {
              text: [
                customer.name || 'Unbekannter Kunde',
                customer.company ? `\n${customer.company}` : '',
                customer.address ? `\n${customer.address}` : '',
                customer.city ? `\n${customer.postal_code || ''} ${customer.city}` : '',
              ]
                .filter(Boolean)
                .join(''),
              bold: true,
              fontSize: 11,
            },
          ],
          margin: [0, 0, 0, 40],
        },

        // Anschreiben
        ...(quote.greeting
          ? [{ text: quote.greeting, margin: [0, 0, 0, 20] }]
          : [
              { text: 'Sehr geehrte Damen und Herren,', margin: [0, 0, 0, 10] },
              { text: 'wir unterbreiten Ihnen folgendes Angebot:', margin: [0, 0, 0, 20] },
            ]),

        // Positionstabelle
        {
          table: {
            headerRows: 1,
            widths: ['*', 'auto', 'auto', 'auto'],
            body: [
              [
                { text: 'Beschreibung', style: 'tableHeader' },
                { text: 'Menge', style: 'tableHeader', alignment: 'right' },
                { text: 'Einzelpreis', style: 'tableHeader', alignment: 'right' },
                { text: 'Gesamt', style: 'tableHeader', alignment: 'right' },
              ],
              ...items.map((item) => [
                { text: item.description || '', fontSize: 10 },
                {
                  text: parseFloat(item.quantity || 0).toFixed(2),
                  alignment: 'right',
                  fontSize: 10,
                },
                { text: formatCurrency(item.unit_price || 0), alignment: 'right', fontSize: 10 },
                { text: formatCurrency(item.total || 0), alignment: 'right', fontSize: 10 },
              ]),
            ],
          },
          layout: {
            hLineWidth: (i, node) => {
              if (i === 0 || i === 1) return 1;
              if (i === node.table.body.length) return 1;
              return 0.5;
            },
            vLineWidth: () => 0,
            hLineColor: (i, node) => {
              if (i === 0 || i === 1 || i === node.table.body.length) return '#333';
              return '#ddd';
            },
            fillColor: (i) => (i === 0 ? '#f3f4f6' : null),
            paddingLeft: () => 8,
            paddingRight: () => 8,
            paddingTop: () => 8,
            paddingBottom: () => 8,
          },
          margin: [0, 0, 0, 20],
        },

        // Summen
        {
          columns: [
            { width: '*', text: '' },
            {
              width: 200,
              stack: [
                {
                  columns: [
                    { text: 'Zwischensumme:', fontSize: 10 },
                    { text: formatCurrency(quote.subtotal), alignment: 'right', fontSize: 10 },
                  ],
                  margin: [0, 0, 0, 5],
                },
                ...(quote.tax_rate > 0
                  ? [
                      {
                        columns: [
                          { text: `zzgl. MwSt. (${quote.tax_rate}%):`, fontSize: 10 },
                          {
                            text: formatCurrency(quote.tax_amount),
                            alignment: 'right',
                            fontSize: 10,
                          },
                        ],
                        margin: [0, 0, 0, 5],
                      },
                    ]
                  : []),
                ...(quote.tax_rate === 0
                  ? [
                      {
                        text: 'Gemäß §19 UStG wird keine Umsatzsteuer berechnet.',
                        fontSize: 8,
                        color: '#666',
                        margin: [0, 0, 0, 10],
                      },
                    ]
                  : []),
                {
                  canvas: [
                    { type: 'line', x1: 0, y1: 0, x2: 200, y2: 0, lineWidth: 2, lineColor: '#333' },
                  ],
                  margin: [0, 10, 0, 10],
                },
                {
                  columns: [
                    { text: 'Gesamtbetrag:', bold: true, fontSize: 12 },
                    {
                      text: formatCurrency(quote.total_amount),
                      alignment: 'right',
                      bold: true,
                      fontSize: 12,
                    },
                  ],
                },
              ],
            },
          ],
        },

        // Bedingungen
        ...(quote.terms
          ? [
              {
                text: 'Bedingungen:',
                bold: true,
                margin: [0, 30, 0, 5],
              },
              {
                text: quote.terms,
                fontSize: 10,
                margin: [0, 0, 0, 20],
              },
            ]
          : []),

        // Notizen
        ...(quote.notes
          ? [
              {
                text: 'Hinweise:',
                bold: true,
                fontSize: 9,
                color: '#666',
                margin: [0, 10, 0, 5],
              },
              {
                text: quote.notes,
                fontSize: 9,
                color: '#666',
                italics: true,
              },
            ]
          : []),

        // Abschluss
        { text: 'Wir freuen uns auf Ihre Rückmeldung!', margin: [0, 30, 0, 10] },
        { text: 'Mit freundlichen Grüßen', margin: [0, 0, 0, 5] },
        { text: settings.name || 'Ihr Unternehmen', bold: true },
      ],

      styles: {
        header: { fontSize: 22, bold: true, color: '#1F2937' },
        sender: { fontSize: 11, bold: true },
        tableHeader: { bold: true, fontSize: 10, color: '#333' },
      },

      defaultStyle: { fontSize: 10, color: '#1F2937' },
    };

    return pdfMake.createPdf(docDefinition);
  },

  async downloadQuote(quote, settings, templateOverride = null) {
    if (USE_BACKEND_PDF) {
      try {
        let template = templateOverride;
        let styleSettings = null;

        if (!template && quote.template_id) {
          const templateData = await templateService.getById(quote.template_id);
          if (templateData) {
            template = templateData.html_content;
            styleSettings = templateData.style_settings;
            if (templateData.logo_path) {
              settings = {
                ...settings,
                logo_url: templateService.getLogoUrl(templateData.logo_path),
              };
            }
          }
        } else if (!template) {
          const defaultTemplate = await templateService.getDefault();
          if (defaultTemplate) {
            template = defaultTemplate.html_content;
            styleSettings = defaultTemplate.style_settings;
            if (defaultTemplate.logo_path) {
              settings = {
                ...settings,
                logo_url: templateService.getLogoUrl(defaultTemplate.logo_path),
              };
            }
          }
        }

        await pdfService.downloadPdf(quote, settings, template, styleSettings, null, 'quote');
        return;
      } catch (error) {
        logger.warn('Backend PDF failed, falling back to pdfMake:', error);
      }
    }

    const pdf = this.generateQuote(quote, settings);
    const filename = `Angebot_${quote.quote_number.replace(/\//g, '-')}.pdf`;
    pdf.download(filename);
  },

  async openQuote(quote, settings, templateOverride = null) {
    if (USE_BACKEND_PDF) {
      try {
        let template = templateOverride;
        let styleSettings = null;

        if (!template && quote.template_id) {
          const templateData = await templateService.getById(quote.template_id);
          if (templateData) {
            template = templateData.html_content;
            styleSettings = templateData.style_settings;
            if (templateData.logo_path) {
              settings = {
                ...settings,
                logo_url: templateService.getLogoUrl(templateData.logo_path),
              };
            }
          }
        } else if (!template) {
          const defaultTemplate = await templateService.getDefault();
          if (defaultTemplate) {
            template = defaultTemplate.html_content;
            styleSettings = defaultTemplate.style_settings;
            if (defaultTemplate.logo_path) {
              settings = {
                ...settings,
                logo_url: templateService.getLogoUrl(defaultTemplate.logo_path),
              };
            }
          }
        }

        await pdfService.openPdf(quote, settings, template, styleSettings, null, 'quote');
        return;
      } catch (error) {
        logger.warn('Backend PDF failed, falling back to pdfMake:', error);
      }
    }

    const pdf = this.generateQuote(quote, settings);
    pdf.open();
  },
};
