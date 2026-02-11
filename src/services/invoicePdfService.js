import pdfMake from 'pdfmake/build/pdfmake';
import * as pdfFonts from 'pdfmake/build/vfs_fonts';
import { formatDate } from '../utils/formatDate';
import { formatCurrency } from '../utils/formatCurrency';
import { supabase } from '../lib/supabaseClient';
import { pdfService } from './pdfService';
import { templateService } from './templateService';
import logger from '../utils/logger';
import { config } from '../lib/config';

// Feature-Flag für Backend-PDF-Generierung
const USE_BACKEND_PDF = config.USE_BACKEND_PDF;

// Fonts korrekt setzen
if (pdfFonts && pdfFonts.pdfMake && pdfFonts.pdfMake.vfs) {
  pdfMake.vfs = pdfFonts.pdfMake.vfs;
} else if (pdfFonts.default && pdfFonts.default.pdfMake) {
  pdfMake.vfs = pdfFonts.default.pdfMake.vfs;
}

export const invoicePdfService = {
  /**
   * Generiert eine Rechnung als PDF
   */
  generateInvoice(invoice, settings) {
    logger.debug('generateInvoice called', { invoiceNumber: invoice.invoice_number });

    const customer = invoice.customer || {};
    const items = Array.isArray(invoice.items) ? invoice.items : [];

    if (items.length === 0) {
      logger.warn('No items found in invoice', invoice.invoice_number);
    }

    const docDefinition = {
      info: {
        title: `Rechnung ${invoice.invoice_number}`,
        author: settings.name || 'Skipper EÜR',
        subject: `Rechnung ${invoice.invoice_number}`,
      },

      pageSize: 'A4',
      pageMargins: [50, 60, 50, 80],

      footer: (currentPage, pageCount) => {
        const footerColumns = [];

        // Spalte 1: KONTAKT - Name + Anschrift (3 Zeilen)
        const addressLines = [];
        if (settings.name) addressLines.push(settings.name);
        if (settings.address) addressLines.push(settings.address);
        if (settings.postal_code || settings.city) {
          addressLines.push(`${settings.postal_code || ''} ${settings.city || ''}`.trim());
        }

        footerColumns.push({
          width: '*',
          stack: [
            {
              text: 'KONTAKT',
              fontSize: 7,
              bold: true,
              color: '#333',
              margin: [0, 0, 0, 3],
            },
            {
              text: addressLines.join('\n'),
              fontSize: 7,
              color: '#666',
            },
          ],
          margin: [50, 0, 10, 0],
        });

        // Spalte 2: Kontaktdaten (Telefon, Email) - KEINE Überschrift
        const contactLines = [];
        if (settings.phone) contactLines.push(`Tel: ${settings.phone}`);
        if (settings.email) contactLines.push(`E-Mail: ${settings.email}`);
        if (settings.website) contactLines.push(`Website: ${settings.website}`);

        if (contactLines.length > 0) {
          footerColumns.push({
            width: '*',
            stack: [
              {
                text: contactLines.join('\n'),
                fontSize: 7,
                color: '#666',
                margin: [0, 13, 0, 0], // Abstand um auf gleicher Höhe zu sein
              },
            ],
            margin: [10, 0, 10, 0],
          });
        }

        // Spalte 3: BANKVERBINDUNG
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
              {
                text: bankLines.join('\n'),
                fontSize: 7,
                color: '#666',
              },
              // Seitenzahl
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
          // Falls keine Bankverbindung, Seitenzahl in letzter vorhandener Spalte
          footerColumns[footerColumns.length - 1].stack.push({
            text: `Seite ${currentPage} von ${pageCount}`,
            alignment: 'right',
            fontSize: 7,
            color: '#999',
            margin: [0, 8, 0, 0],
          });
        }

        return {
          columns: footerColumns,
          margin: [0, 20, 0, 10],
        };
      },

      content: [
        // Header: Absender & Rechnungsinfo
        {
          columns: [
            // Linke Spalte: Absender (nur Name + Anschrift)
            {
              width: '50%',
              stack: [
                {
                  text: settings.name || 'Ihr Unternehmen',
                  style: 'sender',
                  margin: [0, 0, 0, 5],
                },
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
            {
              width: '20%',
              stack: [],
            },
            // Rechte Spalte: Rechnungsdaten
            {
              width: '30%',
              stack: [
                {
                  text: 'RECHNUNG',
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
                        { text: 'Rechnungs-Nr.:', bold: true, fontSize: 9 },
                        { text: invoice.invoice_number, alignment: 'right', fontSize: 9 },
                      ],
                      [
                        { text: 'Datum:', bold: true, fontSize: 9 },
                        { text: formatDate(invoice.invoice_date), alignment: 'right', fontSize: 9 },
                      ],
                      [
                        { text: 'Fällig am:', bold: true, fontSize: 9 },
                        { text: formatDate(invoice.due_date), alignment: 'right', fontSize: 9 },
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
                {
                  text: 'Rechnung an:',
                  fontSize: 9,
                  color: '#666',
                },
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

        // Anschreiben / Grußformel
        ...(invoice.greeting
          ? [
              // Individuelles Anschreiben (wenn vorhanden)
              {
                text: invoice.greeting,
                margin: [0, 0, 0, 20],
              },
            ]
          : [
              // Standard-Grußformel
              {
                text: 'Sehr geehrte Damen und Herren,',
                margin: [0, 0, 0, 10],
              },
              {
                text: 'für die erbrachten Leistungen stellen wir Ihnen folgende Positionen in Rechnung:',
                margin: [0, 0, 0, 20],
              },
            ]),

        // Positionstabelle
        {
          table: {
            headerRows: 1,
            widths: ['*', 'auto', 'auto', 'auto'],
            body: [
              // Header
              [
                { text: 'Beschreibung', style: 'tableHeader' },
                { text: 'Menge', style: 'tableHeader', alignment: 'right' },
                { text: 'Einzelpreis', style: 'tableHeader', alignment: 'right' },
                { text: 'Gesamt', style: 'tableHeader', alignment: 'right' },
              ],
              // Positionen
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
                // Zwischensumme
                {
                  columns: [
                    { text: 'Zwischensumme:', fontSize: 10 },
                    { text: formatCurrency(invoice.subtotal), alignment: 'right', fontSize: 10 },
                  ],
                  margin: [0, 0, 0, 5],
                },
                // MwSt (nur wenn > 0)
                ...(invoice.tax_rate > 0
                  ? [
                      {
                        columns: [
                          { text: `zzgl. MwSt. (${invoice.tax_rate}%):`, fontSize: 10 },
                          {
                            text: formatCurrency(invoice.tax_amount),
                            alignment: 'right',
                            fontSize: 10,
                          },
                        ],
                        margin: [0, 0, 0, 5],
                      },
                    ]
                  : []),
                // Kleinunternehmer-Hinweis
                ...(invoice.tax_rate === 0
                  ? [
                      {
                        text: 'Gemäß §19 UStG wird keine Umsatzsteuer berechnet.',
                        fontSize: 8,
                        color: '#666',
                        margin: [0, 0, 0, 10],
                      },
                    ]
                  : []),
                // Trennlinie
                {
                  canvas: [
                    {
                      type: 'line',
                      x1: 0,
                      y1: 0,
                      x2: 200,
                      y2: 0,
                      lineWidth: 2,
                      lineColor: '#333',
                    },
                  ],
                  margin: [0, 10, 0, 10],
                },
                // Gesamtsumme
                {
                  columns: [
                    { text: 'Gesamtbetrag:', bold: true, fontSize: 12 },
                    {
                      text: formatCurrency(invoice.total_amount),
                      alignment: 'right',
                      bold: true,
                      fontSize: 12,
                    },
                  ],
                  margin: [0, 0, 0, 0],
                },
              ],
            },
          ],
        },

        // Zahlungsbedingungen
        ...(invoice.terms
          ? [
              {
                text: 'Zahlungsbedingungen:',
                bold: true,
                margin: [0, 30, 0, 5],
              },
              {
                text: invoice.terms,
                fontSize: 10,
                margin: [0, 0, 0, 20],
              },
            ]
          : []),

        // Notizen (intern - optional)
        ...(invoice.notes
          ? [
              {
                text: 'Hinweise:',
                bold: true,
                fontSize: 9,
                color: '#666',
                margin: [0, 10, 0, 5],
              },
              {
                text: invoice.notes,
                fontSize: 9,
                color: '#666',
                italics: true,
              },
            ]
          : []),

        // Dankeschön
        {
          text: 'Vielen Dank für Ihr Vertrauen!',
          margin: [0, 30, 0, 10],
        },
        {
          text: 'Mit freundlichen Grüßen',
          margin: [0, 0, 0, 5],
        },
        {
          text: settings.name || 'Ihr Unternehmen',
          bold: true,
        },

        // Prüfcode (wenn vorhanden und nicht leer)
        ...(invoice.invoice_hash && invoice.invoice_hash.length > 0
          ? [
              {
                text: '\n\n',
                fontSize: 8,
                margin: [0, 20, 0, 0],
              },
              {
                text: [
                  { text: 'Prüfcode: ', bold: true, fontSize: 8, color: '#666' },
                  { text: invoice.invoice_hash, fontSize: 7, color: '#999' },
                ],
              },
              {
                text: 'Diese Rechnung wurde kryptographisch gesichert und ist nach Versendung unveränderbar.',
                fontSize: 7,
                color: '#999',
                italics: true,
                margin: [0, 5, 0, 0],
              },
            ]
          : []),
      ],

      styles: {
        header: {
          fontSize: 22,
          bold: true,
          color: '#1F2937',
        },
        sender: {
          fontSize: 11,
          bold: true,
        },
        tableHeader: {
          bold: true,
          fontSize: 10,
          color: '#333',
        },
      },

      defaultStyle: {
        fontSize: 10,
        color: '#1F2937',
      },
    };

    return pdfMake.createPdf(docDefinition);
  },

  /**
   * PDF in Supabase Storage speichern (für versendete Rechnungen)
   */
  async savePdfToStorage(invoice, settings) {
    logger.debug('savePdfToStorage called for invoice:', invoice.invoice_number);

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    try {
      // Versuche zuerst das Backend (Server-seitige Archivierung)
      if (USE_BACKEND_PDF) {
        try {
          logger.debug('Archiving PDF via backend service...');

          // Template laden falls vorhanden
          let template = null;
          let styleSettings = null;

          if (invoice.template_id) {
            const templateData = await templateService.getById(invoice.template_id);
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
          } else {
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

          // Backend macht alles: PDF generieren + Upload + DB Update
          const eInvoiceFormat = invoice.e_invoice_format === 'zugferd' ? 'zugferd' : null;
          const pdfPath = await pdfService.archivePdf(
            invoice,
            settings,
            user.id,
            template,
            styleSettings,
            eInvoiceFormat
          );
          logger.info('PDF archived via backend:', pdfPath);
          return pdfPath;
        } catch (backendError) {
          logger.warn(
            'Backend archiving failed, falling back to client-side:',
            backendError.message
          );
        }
      }

      // Fallback: Client-seitige Archivierung mit pdfMake
      logger.debug('Generating PDF via pdfMake (fallback)...');
      const pdf = this.generateInvoice(invoice, settings);

      const dataUrl = await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => {
          reject(new Error('PDF generation timeout'));
        }, 30000);

        try {
          pdf.getDataUrl((result) => {
            clearTimeout(timeout);
            resolve(result);
          });
        } catch (error) {
          clearTimeout(timeout);
          reject(error);
        }
      });

      const base64 = dataUrl.split(',')[1];
      const binaryString = atob(base64);
      const bytes = new Uint8Array(binaryString.length);
      for (let i = 0; i < binaryString.length; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: 'application/pdf' });

      const filename = `${invoice.invoice_number.replace(/\//g, '-')}.pdf`;
      const filePath = `${user.id}/invoices/${filename}`;

      logger.debug('Uploading to storage:', filePath);

      const { error: uploadError } = await supabase.storage
        .from('receipts')
        .upload(filePath, blob, {
          contentType: 'application/pdf',
          upsert: true,
        });

      if (uploadError) throw uploadError;

      const { error: dbError } = await supabase
        .from('invoices')
        .update({
          pdf_path: filePath,
          pdf_generated_at: new Date().toISOString(),
        })
        .eq('id', invoice.id);

      if (dbError) throw dbError;

      logger.info('PDF archived via fallback');
      return filePath;
    } catch (error) {
      logger.error('PDF archiving error:', error);
      throw error;
    }
  },

  /**
   * Gespeichertes PDF aus Storage abrufen
   */
  async getStoredPdfUrl(pdfPath) {
    if (!pdfPath) return null;

    const { data, error } = await supabase.storage.from('receipts').createSignedUrl(pdfPath, 3600); // 1 Stunde gültig

    if (error) throw error;
    return data.signedUrl;
  },

  /**
   * PDF herunterladen (immer on-the-fly generiert)
   * HINWEIS: PDF-Archivierung vorübergehend deaktiviert (siehe TODO in invoiceService.js)
   */
  async downloadInvoice(invoice, settings, templateOverride = null) {
    if (USE_BACKEND_PDF) {
      // Neues Backend verwenden
      try {
        let template = templateOverride;
        let styleSettings = null;

        // Template laden wenn nicht übergeben
        if (!template && invoice.template_id) {
          const templateData = await templateService.getById(invoice.template_id);
          if (templateData) {
            template = templateData.html_content;
            styleSettings = templateData.style_settings;
            // Logo-URL hinzufügen falls vorhanden
            if (templateData.logo_path) {
              settings = {
                ...settings,
                logo_url: templateService.getLogoUrl(templateData.logo_path),
              };
            }
          }
        } else if (!template) {
          // Default-Template laden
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

        const eInvoiceFormat = invoice.e_invoice_format === 'zugferd' ? 'zugferd' : null;
        await pdfService.downloadPdf(invoice, settings, template, styleSettings, eInvoiceFormat);
        return;
      } catch (error) {
        logger.warn('Backend PDF failed, falling back to pdfMake:', error);
        // Fallback zu pdfMake
      }
    }

    // Legacy pdfMake
    const pdf = this.generateInvoice(invoice, settings);
    const filename = `Rechnung_${invoice.invoice_number.replace(/\//g, '-')}.pdf`;
    pdf.download(filename);
  },

  /**
   * PDF in neuem Tab öffnen (immer on-the-fly generiert)
   * HINWEIS: PDF-Archivierung vorübergehend deaktiviert (siehe TODO in invoiceService.js)
   */
  async openInvoice(invoice, settings, templateOverride = null) {
    if (USE_BACKEND_PDF) {
      // Neues Backend verwenden
      try {
        let template = templateOverride;
        let styleSettings = null;

        // Template laden wenn nicht übergeben
        if (!template && invoice.template_id) {
          const templateData = await templateService.getById(invoice.template_id);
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
          // Default-Template laden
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

        const eInvoiceFormat = invoice.e_invoice_format === 'zugferd' ? 'zugferd' : null;
        await pdfService.openPdf(invoice, settings, template, styleSettings, eInvoiceFormat);
        return;
      } catch (error) {
        logger.warn('Backend PDF failed, falling back to pdfMake:', error);
        // Fallback zu pdfMake
      }
    }

    // Legacy pdfMake
    const pdf = this.generateInvoice(invoice, settings);
    pdf.open();
  },
};
