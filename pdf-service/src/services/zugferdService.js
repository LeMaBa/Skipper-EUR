const Handlebars = require('handlebars');
const fs = require('fs');
const path = require('path');
const { PDFDocument, PDFName, PDFString, PDFArray, PDFDict, PDFHexString, AFRelationship } = require('pdf-lib');

// ZUGFeRD XML Template laden
const xmlTemplatePath = path.join(__dirname, '../templates/zugferd-basic.xml');
const xmlTemplateSource = fs.readFileSync(xmlTemplatePath, 'utf-8');
const xmlTemplate = Handlebars.compile(xmlTemplateSource);

// Laendercode-Mapping (haeufigste)
const countryCodeMap = {
  'deutschland': 'DE',
  'germany': 'DE',
  'oesterreich': 'AT',
  'österreich': 'AT',
  'austria': 'AT',
  'schweiz': 'CH',
  'switzerland': 'CH',
  'frankreich': 'FR',
  'france': 'FR',
  'italien': 'IT',
  'italy': 'IT',
  'niederlande': 'NL',
  'netherlands': 'NL',
  'belgien': 'BE',
  'belgium': 'BE',
  'luxemburg': 'LU',
  'luxembourg': 'LU',
  'spanien': 'ES',
  'spain': 'ES',
  'polen': 'PL',
  'poland': 'PL',
  'tschechien': 'CZ',
  'czech republic': 'CZ',
  'daenemark': 'DK',
  'dänemark': 'DK',
  'denmark': 'DK',
  'schweden': 'SE',
  'sweden': 'SE',
  'vereinigtes koenigreich': 'GB',
  'united kingdom': 'GB'
};

/**
 * Laendercode ermitteln (ISO 3166-1 alpha-2)
 */
function mapCountryCode(country) {
  if (!country) return 'DE';
  // Bereits ein 2-Buchstaben-Code
  if (/^[A-Z]{2}$/.test(country)) return country;
  const lookup = country.toLowerCase().trim();
  return countryCodeMap[lookup] || 'DE';
}

/**
 * Datum ins UN/CEFACT Format 102 (YYYYMMDD)
 */
function formatDateCII(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}${month}${day}`;
}

/**
 * Betrag formatieren: 2 Dezimalstellen, Punkt als Trenner
 */
function formatDecimal(value) {
  const num = parseFloat(value);
  if (isNaN(num)) return '0.00';
  return num.toFixed(2);
}

/**
 * XML-Sonderzeichen escapen
 */
function escapeXml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Handlebars Helper fuer XML-Escaping registrieren
Handlebars.registerHelper('xmlEscape', function(str) {
  return new Handlebars.SafeString(escapeXml(str));
});

/**
 * Invoice-Daten auf XML-Template-Variablen mappen
 */
function mapInvoiceToXmlData(invoice, settings) {
  const customer = invoice.customer || {};
  const isSmallBusiness = parseFloat(invoice.tax_rate) === 0;

  return {
    invoice_number: escapeXml(invoice.invoice_number),
    invoice_date_formatted: formatDateCII(invoice.invoice_date),
    due_date_formatted: formatDateCII(invoice.due_date),

    // Verkaeufer
    seller_name: escapeXml(settings.name),
    seller_address: escapeXml(settings.address),
    seller_postal_code: escapeXml(settings.postal_code),
    seller_city: escapeXml(settings.city),
    seller_country_code: mapCountryCode(settings.country),
    seller_ust_id: escapeXml(settings.ust_id),
    seller_tax_number: escapeXml(settings.tax_number),
    seller_iban: escapeXml(settings.iban),
    seller_bic: escapeXml(settings.bic),

    // Kaeufer
    buyer_name: escapeXml(customer.company || customer.name),
    buyer_address: escapeXml(customer.address),
    buyer_postal_code: escapeXml(customer.postal_code),
    buyer_city: escapeXml(customer.city),
    buyer_country_code: mapCountryCode(customer.country),
    buyer_ust_id: escapeXml(customer.ust_id),
    buyer_reference: escapeXml(invoice.buyer_reference),

    // Positionen
    items: (invoice.items || []).map((item, i) => ({
      line_id: String(i + 1),
      description: escapeXml(item.description),
      quantity: formatDecimal(item.quantity),
      unit_price: formatDecimal(item.unit_price),
      total: formatDecimal((parseFloat(item.quantity) || 0) * (parseFloat(item.unit_price) || 0))
    })),

    // Betraege
    subtotal: formatDecimal(invoice.subtotal),
    tax_rate: formatDecimal(invoice.tax_rate),
    tax_amount: formatDecimal(invoice.tax_amount),
    total_amount: formatDecimal(invoice.total_amount),

    // Steuer-Kategorie
    tax_category_code: isSmallBusiness ? 'E' : 'S',
    is_small_business: isSmallBusiness,
    small_business_text: 'Kleinunternehmer gemaess §19 UStG - keine Umsatzsteuer ausgewiesen'
  };
}

/**
 * ZUGFeRD XML generieren
 */
function generateXml(invoice, settings) {
  const data = mapInvoiceToXmlData(invoice, settings);
  return xmlTemplate(data);
}

/**
 * XML in PDF einbetten und PDF/A-3b Metadaten setzen
 */
async function embedXmlInPdf(pdfBytes, xmlString) {
  const pdfDoc = await PDFDocument.load(pdfBytes);

  // XMP Metadata fuer PDF/A-3b und ZUGFeRD
  const creationDate = new Date().toISOString();
  const xmpMetadata = `<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
  <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
    <rdf:Description rdf:about=""
      xmlns:dc="http://purl.org/dc/elements/1.1/"
      xmlns:pdf="http://ns.adobe.com/pdf/1.3/"
      xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/"
      xmlns:fx="urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#"
      xmlns:pdfaExtension="http://www.aiim.org/pdfa/ns/extension/"
      xmlns:pdfaSchema="http://www.aiim.org/pdfa/ns/schema#"
      xmlns:pdfaProperty="http://www.aiim.org/pdfa/ns/property#">
      <pdfaid:part>3</pdfaid:part>
      <pdfaid:conformance>B</pdfaid:conformance>
      <fx:DocumentType>INVOICE</fx:DocumentType>
      <fx:DocumentFileName>factur-x.xml</fx:DocumentFileName>
      <fx:Version>1.0</fx:Version>
      <fx:ConformanceLevel>BASIC</fx:ConformanceLevel>
      <dc:title>
        <rdf:Alt>
          <rdf:li xml:lang="x-default">Factur-X Invoice</rdf:li>
        </rdf:Alt>
      </dc:title>
      <dc:creator>
        <rdf:Seq>
          <rdf:li>Skipper-EUR</rdf:li>
        </rdf:Seq>
      </dc:creator>
      <dc:description>
        <rdf:Alt>
          <rdf:li xml:lang="x-default">Factur-X/ZUGFeRD BASIC Invoice</rdf:li>
        </rdf:Alt>
      </dc:description>
      <pdf:Producer>Skipper-EUR pdf-service (pdf-lib)</pdf:Producer>
      <pdfaExtension:schemas>
        <rdf:Bag>
          <rdf:li rdf:parseType="Resource">
            <pdfaSchema:schema>Factur-X PDFA Extension Schema</pdfaSchema:schema>
            <pdfaSchema:namespaceURI>urn:factur-x:pdfa:CrossIndustryDocument:invoice:1p0#</pdfaSchema:namespaceURI>
            <pdfaSchema:prefix>fx</pdfaSchema:prefix>
            <pdfaSchema:property>
              <rdf:Seq>
                <rdf:li rdf:parseType="Resource">
                  <pdfaProperty:name>DocumentFileName</pdfaProperty:name>
                  <pdfaProperty:valueType>Text</pdfaProperty:valueType>
                  <pdfaProperty:category>external</pdfaProperty:category>
                  <pdfaProperty:description>Name of the embedded XML invoice file</pdfaProperty:description>
                </rdf:li>
                <rdf:li rdf:parseType="Resource">
                  <pdfaProperty:name>DocumentType</pdfaProperty:name>
                  <pdfaProperty:valueType>Text</pdfaProperty:valueType>
                  <pdfaProperty:category>external</pdfaProperty:category>
                  <pdfaProperty:description>INVOICE</pdfaProperty:description>
                </rdf:li>
                <rdf:li rdf:parseType="Resource">
                  <pdfaProperty:name>Version</pdfaProperty:name>
                  <pdfaProperty:valueType>Text</pdfaProperty:valueType>
                  <pdfaProperty:category>external</pdfaProperty:category>
                  <pdfaProperty:description>Version of the Factur-X standard</pdfaProperty:description>
                </rdf:li>
                <rdf:li rdf:parseType="Resource">
                  <pdfaProperty:name>ConformanceLevel</pdfaProperty:name>
                  <pdfaProperty:valueType>Text</pdfaProperty:valueType>
                  <pdfaProperty:category>external</pdfaProperty:category>
                  <pdfaProperty:description>Conformance level of the Factur-X invoice</pdfaProperty:description>
                </rdf:li>
              </rdf:Seq>
            </pdfaSchema:property>
          </rdf:li>
        </rdf:Bag>
      </pdfaExtension:schemas>
    </rdf:Description>
  </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;

  // XMP Metadata als Stream setzen
  const metadataXml = Buffer.from(xmpMetadata, 'utf-8');
  const metadataStream = pdfDoc.context.stream(metadataXml, {
    Type: 'Metadata',
    Subtype: 'XML',
    Length: metadataXml.length
  });
  const metadataRef = pdfDoc.context.register(metadataStream);
  pdfDoc.catalog.set(PDFName.of('Metadata'), metadataRef);

  // XML als eingebettete Datei hinzufuegen
  const xmlBytes = Buffer.from(xmlString, 'utf-8');

  // File Stream erstellen
  const fileStream = pdfDoc.context.stream(xmlBytes, {
    Type: 'EmbeddedFile',
    Subtype: PDFName.of('text/xml'),
    Length: xmlBytes.length
  });
  const fileStreamRef = pdfDoc.context.register(fileStream);

  // Filespec Dictionary
  const filespecDict = pdfDoc.context.obj({
    Type: 'Filespec',
    F: PDFString.of('factur-x.xml'),
    UF: PDFHexString.fromText('factur-x.xml'),
    Desc: PDFString.of('Factur-X/ZUGFeRD XML Invoice'),
    AFRelationship: PDFName.of('Data'),
    EF: pdfDoc.context.obj({
      F: fileStreamRef,
      UF: fileStreamRef
    })
  });
  const filespecRef = pdfDoc.context.register(filespecDict);

  // EmbeddedFiles Name Tree
  const efNameTree = pdfDoc.context.obj({
    Names: [PDFHexString.fromText('factur-x.xml'), filespecRef]
  });
  const efNameTreeRef = pdfDoc.context.register(efNameTree);

  // Names Dictionary im Catalog
  let namesDict = pdfDoc.catalog.lookup(PDFName.of('Names'));
  if (namesDict) {
    namesDict.set(PDFName.of('EmbeddedFiles'), efNameTreeRef);
  } else {
    const newNamesDict = pdfDoc.context.obj({
      EmbeddedFiles: efNameTreeRef
    });
    const newNamesDictRef = pdfDoc.context.register(newNamesDict);
    pdfDoc.catalog.set(PDFName.of('Names'), newNamesDictRef);
  }

  // AF (Associated Files) Array am Catalog
  const afArray = pdfDoc.context.obj([filespecRef]);
  const afArrayRef = pdfDoc.context.register(afArray);
  pdfDoc.catalog.set(PDFName.of('AF'), afArrayRef);

  // OutputIntent fuer PDF/A-3b (sRGB)
  const outputIntentDict = pdfDoc.context.obj({
    Type: 'OutputIntent',
    S: PDFName.of('GTS_PDFA1'),
    RegistryName: PDFString.of('http://www.color.org'),
    OutputConditionIdentifier: PDFString.of('sRGB'),
    Info: PDFString.of('sRGB IEC61966-2.1')
  });
  const outputIntentRef = pdfDoc.context.register(outputIntentDict);

  const outputIntentsArray = pdfDoc.context.obj([outputIntentRef]);
  const outputIntentsArrayRef = pdfDoc.context.register(outputIntentsArray);
  pdfDoc.catalog.set(PDFName.of('OutputIntents'), outputIntentsArrayRef);

  // MarkInfo fuer PDF/A Konformitaet
  const markInfoDict = pdfDoc.context.obj({
    Marked: true
  });
  const markInfoRef = pdfDoc.context.register(markInfoDict);
  pdfDoc.catalog.set(PDFName.of('MarkInfo'), markInfoRef);

  const modifiedPdfBytes = await pdfDoc.save();
  return Buffer.from(modifiedPdfBytes);
}

/**
 * Komplettes ZUGFeRD PDF generieren (XML + PDF/A-3b Embedding)
 */
async function generateZugferdPdf(invoice, settings, pdfBuffer) {
  const xmlString = generateXml(invoice, settings);
  const zugferdBuffer = await embedXmlInPdf(pdfBuffer, xmlString);
  return zugferdBuffer;
}

module.exports = {
  generateXml,
  embedXmlInPdf,
  generateZugferdPdf,
  mapCountryCode,
  formatDateCII,
  formatDecimal
};
