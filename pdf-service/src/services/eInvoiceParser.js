const { PDFDocument, PDFName, PDFHexString } = require('pdf-lib');
const { XMLParser } = require('fast-xml-parser');

/**
 * Extrahiert eingebettetes XML aus einem ZUGFeRD/Factur-X PDF
 */
async function extractXmlFromPdf(pdfBuffer) {
  const pdfDoc = await PDFDocument.load(pdfBuffer, { ignoreEncryption: true });
  const catalog = pdfDoc.catalog;

  // 1. Versuch: Names > EmbeddedFiles Name-Tree
  const namesDict = catalog.lookup(PDFName.of('Names'));
  if (namesDict) {
    const efTree = namesDict.lookup(PDFName.of('EmbeddedFiles'));
    if (efTree) {
      const xml = extractFromNameTree(efTree, pdfDoc);
      if (xml) return xml;
    }
  }

  // 2. Versuch: AF (Associated Files) Array
  const afArray = catalog.lookup(PDFName.of('AF'));
  if (afArray) {
    const xml = extractFromAFArray(afArray, pdfDoc);
    if (xml) return xml;
  }

  return null;
}

/**
 * Durchsucht einen EmbeddedFiles Name-Tree nach ZUGFeRD/Factur-X XML
 */
function extractFromNameTree(efTree, pdfDoc) {
  const namesArray = efTree.lookup(PDFName.of('Names'));
  if (!namesArray) return null;

  const knownNames = ['factur-x.xml', 'zugferd-invoice.xml', 'xrechnung.xml'];

  // Names-Array: [Name1, Filespec1, Name2, Filespec2, ...]
  const entries = namesArray.asArray ? namesArray.asArray() : [];
  for (let i = 0; i < entries.length - 1; i += 2) {
    const nameObj = entries[i];
    let name = '';
    if (nameObj instanceof PDFHexString) {
      name = nameObj.decodeText();
    } else if (nameObj.asString) {
      name = nameObj.asString();
    } else if (typeof nameObj.value === 'string') {
      name = nameObj.value;
    }

    const nameLower = name.toLowerCase();
    if (knownNames.some((k) => nameLower.includes(k)) || nameLower.endsWith('.xml')) {
      const filespec = pdfDoc.context.lookup(entries[i + 1]);
      const xml = extractStreamFromFilespec(filespec, pdfDoc);
      if (xml) return xml;
    }
  }
  return null;
}

/**
 * Durchsucht ein AF-Array nach XML-Attachments
 */
function extractFromAFArray(afArray, pdfDoc) {
  const entries = afArray.asArray ? afArray.asArray() : [];
  for (const ref of entries) {
    const filespec = pdfDoc.context.lookup(ref);
    if (!filespec) continue;
    const xml = extractStreamFromFilespec(filespec, pdfDoc);
    if (xml) return xml;
  }
  return null;
}

/**
 * Extrahiert den XML-Stream aus einem Filespec-Dictionary
 */
function extractStreamFromFilespec(filespec, pdfDoc) {
  if (!filespec) return null;

  const efDict = filespec.lookup(PDFName.of('EF'));
  if (!efDict) return null;

  // Bevorzuge UF, dann F
  const streamRef = efDict.lookup(PDFName.of('UF')) || efDict.lookup(PDFName.of('F'));
  if (!streamRef) return null;

  const stream = pdfDoc.context.lookup(streamRef);
  if (!stream) return null;

  const bytes = stream.getContents ? stream.getContents() : stream.contents;
  if (!bytes) return null;

  return Buffer.from(bytes).toString('utf-8');
}

/**
 * Parst CII/ZUGFeRD XML und extrahiert Rechnungsdaten
 */
function parseCiiInvoice(xmlString) {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    removeNSPrefix: true,
    // SEC-07: Disable entity processing to prevent XXE attacks
    processEntities: false,
    htmlEntities: false,
    isArray: (name) => {
      return [
        'IncludedSupplyChainTradeLineItem',
        'SpecifiedTaxRegistration',
        'ApplicableTradeTax',
      ].includes(name);
    },
  });

  const doc = parser.parse(xmlString);

  // Root kann CrossIndustryInvoice oder CrossIndustryDocument sein
  const root = doc.CrossIndustryInvoice || doc.CrossIndustryDocument || doc;

  const exchangedDoc = root.ExchangedDocument || {};
  const transaction = root.SupplyChainTradeTransaction || {};
  const agreement = transaction.ApplicableHeaderTradeAgreement || {};
  const delivery = transaction.ApplicableHeaderTradeDelivery || {};
  const settlement = transaction.ApplicableHeaderTradeSettlement || {};
  const monetarySummation = settlement.SpecifiedTradeSettlementHeaderMonetarySummation || {};

  // Datum parsen (Format 102: YYYYMMDD)
  const dateObj = exchangedDoc.IssueDateTime?.DateTimeString || exchangedDoc.IssueDateTime;
  let dateStr = '';
  if (typeof dateObj === 'object' && dateObj !== null) {
    dateStr = dateObj['#text'] || dateObj.value || '';
  } else {
    dateStr = String(dateObj || '');
  }
  const date = parseDateCII(dateStr);

  // Typ-Code (380=Rechnung, 381=Gutschrift)
  const typeCode = String(exchangedDoc.TypeCode || '380');

  // Seller
  const sellerParty = agreement.SellerTradeParty || {};
  const sellerAddress = sellerParty.PostalTradeAddress || {};
  const sellerTaxRegs = sellerParty.SpecifiedTaxRegistration || [];
  const seller = {
    name: sellerParty.Name || '',
    address: sellerAddress.LineOne || '',
    postal_code: sellerAddress.PostcodeCode || '',
    city: sellerAddress.CityName || '',
    country: sellerAddress.CountryID || '',
    tax_id: extractTaxId(sellerTaxRegs),
  };

  // Buyer
  const buyerParty = agreement.BuyerTradeParty || {};
  const buyerAddress = buyerParty.PostalTradeAddress || {};

  // Betraege
  const grandTotal = parseFloat(monetarySummation.GrandTotalAmount || 0);
  const taxTotal = parseFloat(monetarySummation.TaxTotalAmount || 0);
  const netTotal = parseFloat(
    monetarySummation.TaxBasisTotalAmount || monetarySummation.LineTotalAmount || 0
  );

  // Waehrung
  const currency = settlement.InvoiceCurrencyCode || 'EUR';

  // Positionen
  const lineItems = parseLineItems(transaction.IncludedSupplyChainTradeLineItem || []);

  return {
    date,
    description: seller.name,
    amount: grandTotal,
    receipt_no: String(exchangedDoc.ID || ''),
    tax_amount: taxTotal,
    net_amount: netTotal,
    currency,
    seller,
    buyer: {
      name: buyerParty.Name || '',
      address: buyerAddress.LineOne || '',
      postal_code: buyerAddress.PostcodeCode || '',
      city: buyerAddress.CityName || '',
      country: buyerAddress.CountryID || '',
    },
    line_items: lineItems,
    type_code: typeCode,
  };
}

/**
 * Parst UBL/XRechnung XML
 */
function parseUblInvoice(xmlString) {
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    removeNSPrefix: true,
    // SEC-07: Disable entity processing to prevent XXE attacks
    processEntities: false,
    htmlEntities: false,
    isArray: (name) => {
      return ['InvoiceLine', 'CreditNoteLine', 'TaxSubtotal'].includes(name);
    },
  });

  const doc = parser.parse(xmlString);
  const root = doc.Invoice || doc.CreditNote || doc;

  // Datum
  const date = root.IssueDate || '';

  // Typ
  const typeCode = root.InvoiceTypeCode || (doc.CreditNote ? '381' : '380');

  // Supplier/Seller
  const supplierParty = root.AccountingSupplierParty?.Party || {};
  const supplierAddress = supplierParty.PostalAddress || {};
  const seller = {
    name: supplierParty.PartyName?.Name || supplierParty.PartyLegalEntity?.RegistrationName || '',
    address: supplierAddress.StreetName || '',
    postal_code: supplierAddress.PostalZone || '',
    city: supplierAddress.CityName || '',
    country: supplierAddress.Country?.IdentificationCode || '',
    tax_id: supplierParty.PartyTaxScheme?.CompanyID || '',
  };

  // Buyer
  const customerParty = root.AccountingCustomerParty?.Party || {};
  const customerAddress = customerParty.PostalAddress || {};

  // Betraege
  const legalTotal = root.LegalMonetaryTotal || {};
  const grandTotal = parseFloat(
    legalTotal.TaxInclusiveAmount?.['#text'] ||
      legalTotal.TaxInclusiveAmount ||
      legalTotal.PayableAmount?.['#text'] ||
      legalTotal.PayableAmount ||
      0
  );
  const taxTotal = parseFloat(root.TaxTotal?.TaxAmount?.['#text'] || root.TaxTotal?.TaxAmount || 0);
  const netTotal = parseFloat(
    legalTotal.TaxExclusiveAmount?.['#text'] || legalTotal.TaxExclusiveAmount || 0
  );

  // Waehrung
  const currency = root.DocumentCurrencyCode || 'EUR';

  // Positionen
  const lines = root.InvoiceLine || root.CreditNoteLine || [];
  const lineItems = (Array.isArray(lines) ? lines : [lines]).filter(Boolean).map((line) => {
    const price = line.Price?.PriceAmount?.['#text'] || line.Price?.PriceAmount || 0;
    const qty =
      line.InvoicedQuantity?.['#text'] ||
      line.InvoicedQuantity ||
      line.CreditedQuantity?.['#text'] ||
      line.CreditedQuantity ||
      1;
    const total = line.LineExtensionAmount?.['#text'] || line.LineExtensionAmount || 0;
    return {
      description: line.Item?.Name || '',
      quantity: parseFloat(qty),
      unit_price: parseFloat(price),
      total: parseFloat(total),
    };
  });

  return {
    date,
    description: seller.name,
    amount: grandTotal,
    receipt_no: String(root.ID || ''),
    tax_amount: taxTotal,
    net_amount: netTotal,
    currency,
    seller,
    buyer: {
      name: customerParty.PartyName?.Name || customerParty.PartyLegalEntity?.RegistrationName || '',
      address: customerAddress.StreetName || '',
      postal_code: customerAddress.PostalZone || '',
      city: customerAddress.CityName || '',
      country: customerAddress.Country?.IdentificationCode || '',
    },
    line_items: lineItems,
    type_code: String(typeCode),
  };
}

/**
 * Datum aus CII-Format parsen (YYYYMMDD → YYYY-MM-DD)
 */
function parseDateCII(dateStr) {
  if (!dateStr) return '';
  const clean = dateStr.replace(/\D/g, '');
  if (clean.length === 8) {
    return `${clean.slice(0, 4)}-${clean.slice(4, 6)}-${clean.slice(6, 8)}`;
  }
  // Fallback: versuche direkte Interpretation
  if (dateStr.match(/^\d{4}-\d{2}-\d{2}/)) {
    return dateStr.slice(0, 10);
  }
  return dateStr;
}

/**
 * Extrahiert USt-IdNr aus SpecifiedTaxRegistration Array
 */
function extractTaxId(taxRegs) {
  if (!Array.isArray(taxRegs)) taxRegs = [taxRegs].filter(Boolean);
  for (const reg of taxRegs) {
    const id = reg?.ID;
    if (!id) continue;
    const value = typeof id === 'object' ? id['#text'] || id.value || '' : String(id);
    if (value) return value;
  }
  return '';
}

/**
 * Parst CII-Positionen
 */
function parseLineItems(items) {
  if (!Array.isArray(items)) items = [items].filter(Boolean);
  return items.map((item) => {
    const product = item.SpecifiedTradeProduct || {};
    const lineAgreement = item.SpecifiedLineTradeAgreement || {};
    const lineDelivery = item.SpecifiedLineTradeDelivery || {};
    const lineSettlement = item.SpecifiedLineTradeSettlement || {};

    const netPrice = lineAgreement.NetPriceProductTradePrice?.ChargeAmount || 0;
    const quantity = lineDelivery.BilledQuantity || 1;
    const qtyValue =
      typeof quantity === 'object' ? quantity['#text'] || quantity.value || 1 : quantity;
    const total =
      lineSettlement.SpecifiedTradeSettlementLineMonetarySummation?.LineTotalAmount || 0;

    return {
      description: product.Name || '',
      quantity: parseFloat(qtyValue),
      unit_price: parseFloat(
        typeof netPrice === 'object' ? netPrice['#text'] || netPrice.value || 0 : netPrice
      ),
      total: parseFloat(typeof total === 'object' ? total['#text'] || total.value || 0 : total),
    };
  });
}

/**
 * Erkennt ob ein XML-String CII oder UBL ist
 */
function detectXmlFormat(xmlString) {
  if (xmlString.includes('CrossIndustryInvoice') || xmlString.includes('CrossIndustryDocument')) {
    return 'cii';
  }
  if (xmlString.includes('<Invoice') || xmlString.includes('<CreditNote')) {
    return 'ubl';
  }
  return 'unknown';
}

/**
 * Orchestrierung: Datei verarbeiten (PDF oder XML)
 */
async function processEInvoice(fileBuffer, originalName) {
  const errors = [];
  let xmlString = null;
  let format = null;

  // Dateityp erkennen
  const header = fileBuffer.slice(0, 10).toString('utf-8');
  const isPdf = header.startsWith('%PDF');
  const isXml = header.trimStart().startsWith('<?xml') || header.trimStart().startsWith('<');

  if (isPdf) {
    // PDF: Eingebettetes XML extrahieren
    xmlString = await extractXmlFromPdf(fileBuffer);
    if (!xmlString) {
      return {
        success: false,
        data: null,
        format: null,
        errors: ['Kein eingebettetes ZUGFeRD/Factur-X XML gefunden'],
      };
    }
  } else if (isXml) {
    xmlString = fileBuffer.toString('utf-8');
  } else {
    return {
      success: false,
      data: null,
      format: null,
      errors: ['Nur PDF- und XML-Dateien sind erlaubt'],
    };
  }

  // XML-Format erkennen
  format = detectXmlFormat(xmlString);

  let data;
  try {
    if (format === 'cii') {
      data = parseCiiInvoice(xmlString);
    } else if (format === 'ubl') {
      data = parseUblInvoice(xmlString);
    } else {
      return {
        success: false,
        data: null,
        format: null,
        errors: ['XML konnte nicht gelesen werden — weder CII noch UBL Format erkannt'],
      };
    }
  } catch (err) {
    return {
      success: false,
      data: null,
      format,
      errors: [`XML konnte nicht gelesen werden: ${err.message}`],
    };
  }

  // Validierungswarnungen
  if (!data.receipt_no) errors.push('Rechnungsnummer fehlt');
  if (!data.date) errors.push('Rechnungsdatum fehlt');
  if (!data.amount) errors.push('Betrag fehlt');
  if (!data.description) errors.push('Absender-Name fehlt');

  return {
    success: true,
    data,
    format,
    errors,
  };
}

module.exports = {
  extractXmlFromPdf,
  parseCiiInvoice,
  parseUblInvoice,
  processEInvoice,
  detectXmlFormat,
};
