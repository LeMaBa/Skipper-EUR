# Skipper-EÜR

**Einnahmen-Überschuss-Rechnung für selbstständige Skipper**

Eine moderne Web-Applikation zur Verwaltung von Einnahmen, Ausgaben und Rechnungen für Kleinunternehmer im Skippergewerbe. Entwickelt mit React, Vite und Supabase.

---

## 🚀 Features

### Kernfunktionen

#### 📊 Dashboard & Analytics
- **Jahresübersicht** mit Einnahmen, Ausgaben und Gewinn
- **Statistik-Karten** mit Vorjahr-Trends (%-Pfeile für Einnahmen, Ausgaben, Gewinn)
- **Kumulierter Umsatz & Gewinn** (AreaChart mit 3 Flächen: Einnahmen, Ausgaben, Gewinn)
- **Monatsverlauf** (Bar Chart) mit optionalem Vorjahr-Vergleich (Toggle)
- **Cashflow-Prognose** (3 Monate voraus, basierend auf offenen Rechnungen + Ausgaben-Durchschnitt)
- **Top 5 Kunden** nach Umsatz mit Rechnungsanzahl und Fortschrittsbalken
- **Kategorien-Charts** (Pie Chart für Ausgaben)
- **Jahresfilter** für beliebige Geschäftsjahre

#### 💰 Einnahmenverwaltung
- **Vollständiges CRUD** (Create, Read, Update, Delete)
- **Auftraggeber & Törn/Anlass** dokumentieren
- **Zahlungsnachweise hochladen** (JPG, PNG, HEIC, PDF bis 10 MB)
- **Verknüpfung mit Rechnungen** - automatische Einnahme bei Rechnung
- **PDF-Vorschau** direkt aus der Einnahmen-Liste
- **Suchfunktion** nach Auftraggeber oder Törn
- **Sortierung** nach Datum (neueste zuerst)

#### 💸 Ausgabenverwaltung
- **Vollständiges CRUD** mit Kategorisierung
- **Kategorien**: Treibstoff, Hafen/Liegeplatz, Versicherung, Wartung, Verpflegung, Sonstiges
- **Automatische Belegnummern** (fortlaufend)
- **Belegverwaltung** (Hochladen von Quittungen/Rechnungen)
- **Filterfunktion** nach Kategorie und Beschreibung
- **Ausgaben nach Kategorie** - Übersicht im Dashboard

#### 📸 OCR Beleg-Erkennung
- **Automatische Texterkennung** aus Kassenbon-Fotos
- **KI-gestützte Datenextraktion** mit lokalem LLM (Ollama)
- **Auto-Fill** von Formularfeldern:
  - Datum
  - Betrag
  - Geschäft/Auftraggeber
  - Kategorie (bei Ausgaben)
- **Selbst-gehostet** - keine Cloud-Abhängigkeit
- **Unterstützte Formate**: JPG, PNG

#### 📋 Angebote & Kostenvoranschläge
- **Angebote erstellen** mit Kunde, Positionen, Steuersatz und Gültigkeitsdatum
- **Status-Workflow**: Entwurf → Versendet → Angenommen/Abgelehnt/Abgelaufen → Umgewandelt
- **In Rechnung umwandeln** - Angenommene Angebote mit einem Klick in eine Rechnung konvertieren (Positionen werden kopiert)
- **Angebots-PDF** mit eigenen Labels ("ANGEBOT", "Angebots-Nr.", "Gültig bis")
- **E-Mail-Versand** des Angebots direkt aus der App
- **Gültigkeitsdatum** mit Standard 30 Tage
- **Bedingungen** anpassbar (Standard: "Dieses Angebot ist freibleibend und 30 Tage gültig.")
- **Automatische Angebotsnummer** im Format AN-YYYY-NNNN

#### 🧾 Rechnungsverwaltung
- **Professionelle Rechnungen erstellen**
- **Kundenverwaltung** integriert
- **Positionen** mit Menge, Einzelpreis und Gesamt
- **Steuersatz konfigurierbar** (0% für Kleinunternehmer, 19% regulär)
- **Status-Workflow**: Entwurf → Versendet → Bezahlt → Storniert
- **Individuelles Anschreiben** pro Rechnung (optional)
- **Fälligkeitsdatum** mit Standardwert (14 Tage)
- **Zahlungsbedingungen** anpassbar

#### 🔒 GoBD-konforme Unveränderbarkeit
- **Automatisches Sperren** beim Versenden
- **SHA-256 Hash** zur Integritätssicherung
- **Audit Trail** - vollständige Änderungshistorie
- **Gesperrte Rechnungen** können nicht mehr bearbeitet werden
- **Lösch-Versuche** werden protokolliert

#### 👥 Kundenverwaltung
- **Vollständige Kontaktdaten** (Name, Firma, Adresse, E-Mail, Telefon)
- **Automatische Kundennummern** (fortlaufend)
- **Rechnungsübersicht** pro Kunde
- **Suche** nach Name, Firma, E-Mail oder Stadt
- **Kartenansicht** mit allen relevanten Infos

#### 📄 PDF-Export
- **Professionelle Rechnungs-PDFs** mit pdfmake
- **Vollständiges Branding**:
  - Name, Adresse, Kontaktdaten
  - Steuernummer
  - Bankverbindung (IBAN, BIC, Bankname)
- **Individuelles Anschreiben** oder Standard-Grußformel
- **Footer mit Sections**:
  - KONTAKT (Name, Adresse)
  - Kontaktdaten (Telefon, E-Mail)
  - BANKVERBINDUNG (Bank, IBAN, BIC)
- **PDF direkt öffnen** oder herunterladen
- **EÜR-Report** als PDF exportieren (Einnahmen + Ausgaben)

#### 📧 E-Mail-Versand
- **Rechnungen per E-Mail versenden** direkt aus der App
- **SMTP-Konfiguration** pro Benutzer (Gmail, Outlook, eigener Server)
- **PDF automatisch anhängen** bei Versand
- **Template-System** mit Handlebars (Platzhalter für Rechnungsdaten)
- **Vorschau-Funktion** vor dem Senden
- **E-Mail-Historie** pro Rechnung (Status: gesendet/fehlgeschlagen)
- **Sichere Passwortspeicherung** (AES-256-GCM verschlüsselt)
- **Standard-CC/BCC** für automatische Kopien

#### 📑 E-Rechnung (ZUGFeRD / XRechnung)
- **Gesetzeskonform** nach EU-Norm EN 16931 (Pflicht ab 2025/2028)
- **ZUGFeRD 2.2 / Factur-X** (BASIC-Profil) - Hybrid-PDF mit eingebettetem XML
- **Abwaertskompatibel** - Empfaenger ohne E-Rechnungs-Software sehen ein normales PDF
- **PDF/A-3b** Konvertierung mit eingebetteter `factur-x.xml`
- **XRechnung-Export** - Reines XML fuer B2G-Kunden (Behoerden)
- **Opt-in pro Rechnung** - Toggle im Rechnungsformular
- **Globaler Default** in Einstellungen (neuer Tab "E-Rechnung")
- **Pflichtfeld-Pruefung** - Automatische Validierung aller EN 16931 Pflichtfelder
- **Steuer-Kategorie-Mapping** - Standard (S) und Kleinunternehmer (E, §19 UStG)
- **Neue Felder**: Kunden-USt-IdNr., Bestellnummer (BT-13), Leitweg-ID (BT-10)
- **Badges** in Rechnungsliste (ZUGFeRD / XRechnung)
- **Download-Dropdown** mit format-spezifischen Optionen

#### 📥 E-Rechnung Import
- **ZUGFeRD-PDF Import** - Eingebettetes XML aus PDF extrahieren (EmbeddedFiles + AF)
- **XRechnung-XML Import** - CII- und UBL-Format unterstuetzt
- **Drag & Drop** - PDF/XML per Drag & Drop oder Dateiauswahl hochladen
- **Daten-Vorschau** - Absender, Rechnungs-Nr., Datum, Betrag vor Uebernahme pruefen
- **Positions-Anzeige** - Einzelpositionen mit Menge, Preis und Gesamt
- **Steuer-Details** - Netto- und MwSt-Betraege in der Vorschau
- **Duplikat-Erkennung** - Warnung bei bereits vorhandener Beleg-Nr.
- **Formular-Vorausfuellung** - Erkannte Daten direkt ins Ausgabenformular uebernehmen
- **Datei-Archivierung** - Original-PDF/XML wird als Beleg gespeichert

#### 📬 IMAP-Posteingang
- **Rechnungen per E-Mail empfangen** - IMAP-Postfach ueberwachen (z.B. invoice@firma.de)
- **IMAP-Konfiguration** in Einstellungen (Host, Port, SSL/TLS, Benutzername, Ordner)
- **Verbindungstest** - IMAP-Verbindung vor dem Speichern pruefen
- **Manueller Abruf** - "Jetzt pruefen" Button im Posteingang
- **Automatisches Polling** - Konfigurierbares Intervall (60-3600 Sekunden)
- **Anhang-Parsing** - PDF/XML-Anhaenge automatisch ueber E-Rechnung-Parser verarbeiten
- **Review-Queue** - Dedizierte Posteingang-Seite mit Status-Filter (Neu / Importiert / Verworfen)
- **Rechnungsvorschau** - Erkannte Absender, Betraege und Rechnungs-Nr. direkt in der Nachricht
- **Import als Ausgabe** - Erkannte Daten mit einem Klick ins Ausgabenformular uebernehmen
- **Deduplizierung** - Gleiche E-Mails werden nicht doppelt gespeichert
- **Sichere Passwortspeicherung** - IMAP-Passwort AES-256-GCM verschluesselt
- **Stateless Service** - Zugangsdaten in Supabase, email-service laedt bei Bedarf

#### ⚠️ Mahnwesen
- **3 Mahnstufen**: Zahlungserinnerung, Mahnung, Letzte Mahnung
- **Konfigurierbare Mahngebühren** pro Stufe (Standard: 0 € / 5 € / 10 €)
- **Konfigurierbare Zahlungsfristen** pro Stufe (Standard: 14 / 10 / 7 Tage)
- **Manueller Versand** per Button - der Skipper entscheidet, wann gemahnt wird
- **E-Mail-Template** mit eskalierendem Ton (freundlich → bestimmt → letzte Warnung)
- **Forderungsaufstellung** in der Mahnung (Rechnungsbetrag + bisherige + aktuelle Gebühren)
- **GoBD-konform**: Mahngebühren separat von der Rechnung (locked invoices bleiben unverändert)
- **Mahnhistorie** pro Rechnung mit E-Mail-Status
- **Dashboard-Widget** "Offene Mahnungen" für schnelle Übersicht
- **Duplikat-Schutz**: Jede Stufe kann pro Rechnung nur einmal versendet werden

#### 📊 Observability & Monitoring
- **Strukturiertes Logging** mit Pino (JSON-Format, Request-IDs, Log-Level)
- **Prometheus-Metriken** für alle Services (HTTP + Business-Metriken)
- **Grafana-Dashboards** vorkonfiguriert (Service Health, Request Rates, Latenz)
- **React Error Boundary** mit automatischem Error-Reporting
- **Web Vitals** Monitoring (LCP, FID, CLS)
- **Erweiterte Health-Checks** mit Dependency-Status

#### 📤 Daten-Export
- **CSV-Export** für Einnahmen und Ausgaben
- **Excel-Export** (XLSX) mit Formatierung
- **PDF-Export** für EÜR-Jahresberichte
- **Vollständiger Backup** (alle Daten als CSV/JSON)

#### 📱 Progressive Web App (PWA)
- **Installierbar** - "Zum Startbildschirm hinzufügen" auf allen Geräten
- **App-Shell Caching** - HTML, CSS, JS werden lokal gecacht
- **Schnelles Laden** durch Precaching mit Workbox
- **Offline-Erkennung** - Banner-Hinweis bei fehlender Verbindung
- **Auto-Update** - Neue Versionen werden automatisch erkannt
- **iOS & Android** - Native App-Feeling ohne App Store

#### 🎨 User Experience
- **Dark Mode** - vollständig implementiert, Toggle direkt in der Sidebar
- **Responsive Design** - funktioniert auf Desktop, Tablet und Mobile
- **Desktop Sidebar-Navigation** - einklappbar (240px ↔ 64px), gruppierte Nav-Items mit Section-Labels, Collapse-State per localStorage persistent
- **Mobile Bottom Bar** - 4 Haupt-Icons + "Mehr"-Menü mit weiteren Seiten inkl. Einstellungen
- **Mobiler Header** - schlanker Header mit Logo und Avatar-Button (navigiert zu Einstellungen)
- **Setup-Dialog** beim ersten Login:
  - Stammdaten erfassen (Name, Adresse, Bank)
  - Kann übersprungen werden
  - Erscheint nur einmal
- **Suchfunktionen** in allen Listen
- **Leere Zustände** mit hilfreichen Call-to-Actions
- **Loading States** für besseres Feedback

#### 🔐 Authentifizierung & Sicherheit
- **Supabase Authentication** - E-Mail/Passwort
- **Row Level Security (RLS)** - jeder User sieht nur seine Daten
- **Sichere Datei-Uploads** - User-isolierte Storage Buckets
- **Session Management** - automatisches Refresh
- **Protected Routes** - nicht eingeloggte User → Login-Seite
- **Audit Trail** ohne auth.users Exposure (Security Fix)

#### ⚙️ Einstellungen
- **Geschäftsjahr** auswählen
- **Persönliche Daten**:
  - Name / Firma
  - Vollständige Adresse
  - Steuernummer
- **Kontaktdaten**:
  - Telefon
  - E-Mail
  - Website (optional)
- **Bankverbindung**:
  - Bankname
  - IBAN
  - BIC
- **Kleinunternehmer-Grenze** (Standard: 100.000 €)
- **Manuelles Backup** - Export aller Daten
- **E-Mail-Einstellungen** (Tab):
  - SMTP-Server konfigurieren
  - Absender-E-Mail & Name
  - Reply-To Adresse
  - Standard-CC/BCC
  - Verbindungstest
  - IMAP-Posteingang konfigurieren (Host, Port, SSL, Ordner, Intervall)
  - IMAP-Verbindungstest
- **Mahnwesen** (Tab):
  - Mahngebühren pro Stufe konfigurieren
  - Zahlungsfristen pro Stufe anpassen
- **E-Rechnung** (Tab):
  - Globaler Toggle (E-Rechnung standardmaessig aktivieren)
  - Profil-Auswahl (BASIC)
  - Pflichtfeld-Pruefung (visuelle Checkliste)

---

## 🛠️ Technologie-Stack

### Frontend
- **React 18** - UI Framework
- **Vite** - Build Tool & Dev Server
- **Tailwind CSS** - Utility-First CSS
- **React Router** - Client-Side Routing
- **Lucide React** - Icon Library
- **pdfmake** - PDF-Generierung im Browser
- **vite-plugin-pwa** - PWA mit Workbox Service Worker

### Backend (Supabase)
- **PostgreSQL** - Relationale Datenbank
- **Row Level Security** - Multi-Tenant Datenisolation
- **Supabase Auth** - Authentifizierung
- **Supabase Storage** - Datei-Uploads (Belege)
- **Realtime** (optional nutzbar für Live-Updates)

### Datenbank-Features
- **Automatische Backups** (täglich, 7 Tage Retention)
- **Trigger & Functions** für Audit Trail
- **Foreign Key Constraints** für Datenintegrität
- **Indizes** für Performance

### Backend-Services (Docker)
- **PaddleOCR** - Texterkennung aus Bildern
- **Ollama** - Lokales LLM (Llama 3.2) für Datenextraktion
- **OCR-API** - Node.js Service zur Orchestrierung
- **PDF-Service** - Puppeteer-basierte PDF-Generierung + ZUGFeRD (pdf-lib)
- **Email-Service** - Nodemailer-basierter E-Mail-Versand + IMAP-Posteingang (ImapFlow)

### Monitoring
- **Prometheus** - Metriken-Sammlung und Alerting
- **Grafana** - Dashboards und Visualisierung
- **Pino** - Strukturiertes JSON-Logging
- **prom-client** - Prometheus-Metriken für Node.js
- **web-vitals** - Frontend Performance Monitoring

---

## 📦 Installation

### Voraussetzungen
- Node.js 18+ und npm
- Supabase Account (kostenlos bei [supabase.com](https://supabase.com))

### 1. Repository klonen
```bash
git clone <repository-url>
cd Skipper-EÜR/skipper-eur
```

### 2. Dependencies installieren
```bash
npm install
```

### 3. Supabase Projekt erstellen
1. Neues Projekt auf [supabase.com](https://supabase.com) erstellen
2. Region: **Europe (Frankfurt)** empfohlen
3. API Keys notieren (Project URL + anon key)

### 4. Datenbank einrichten
Führe alle SQL-Migrationen in dieser Reihenfolge im Supabase SQL Editor aus:

```bash
skipper-eur/supabase-migrations/
  01_initial_schema.sql              # Basis-Tabellen (income, expenses, settings)
  03_invoices_and_customers.sql     # Rechnungen & Kunden
  04_audit_trail.sql                 # GoBD Audit Trail & Unveränderbarkeit
  05_fix_audit_triggers.sql          # Trigger-Fixes
  06_add_pdf_columns.sql             # PDF-Archivierung
  07_add_user_details.sql            # Erweiterte Stammdaten
  08_add_customer_number.sql         # Automatische Kundennummern
  09_add_invoice_greeting.sql        # Individuelles Anschreiben
  10_add_setup_completed.sql         # Setup-Dialog Flag
  11_fix_audit_trail_security.sql    # Security Fix (auth.users)
  12_custom_categories.sql           # Benutzerdefinierte Kategorien
  13_invoice_templates.sql           # PDF-Templates
  14_email_settings_and_logs.sql     # E-Mail-Einstellungen & Logs
  15_dunning_system.sql              # Mahnwesen (Mahnstufen & Historie)
  16_e_invoice_fields.sql            # E-Rechnung (ZUGFeRD/XRechnung)
  17_imap_inbox.sql                  # IMAP-Posteingang & inbox_messages
  18_quotes.sql                      # Angebote & Kostenvoranschläge
```

### 5. Environment Variables
Erstelle `.env` Datei:

```env
# Supabase
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...
SUPABASE_SERVICE_KEY=eyJhbGc...  # Nur für Backend-Services

# PDF-Service
VITE_USE_BACKEND_PDF=true
VITE_PDF_SERVICE_URL=http://localhost:3002

# Email-Service
VITE_EMAIL_SERVICE_URL=http://localhost:3003
EMAIL_ENCRYPTION_KEY=dein-sicherer-key  # openssl rand -base64 32
```

**Wichtig:** `.env` zu `.gitignore` hinzufügen!

### 6. Development Server starten
```bash
npm run dev
```

App läuft auf `http://localhost:5173`

### 7. Backend-Services starten (optional)

#### OCR-Services (Beleg-Erkennung)
```bash
# OCR-Services starten
docker-compose up -d paddleocr ollama ocr-api

# Ollama Model herunterladen (einmalig, ca. 2 GB)
docker exec skipper-ollama ollama pull llama3.2

# Status prüfen
curl http://localhost:3001/api/status
```

#### PDF & Email Services
```bash
# PDF-Service starten (für Backend-PDF-Generierung)
docker-compose up -d pdf-service

# Email-Service starten (für E-Mail-Versand)
docker-compose up -d email-service

# Status prüfen
curl http://localhost:3002/health  # PDF-Service
curl http://localhost:3003/health  # Email-Service
```

#### Monitoring Services
```bash
# Prometheus + Grafana starten
docker-compose up -d prometheus grafana

# Grafana öffnen (Login: admin / skipper)
# http://localhost:3100
```

**Ressourcen-Anforderungen:**
| Service | RAM | Port | Funktion |
|---------|-----|------|----------|
| PaddleOCR | ~2 GB | 8866 | Texterkennung |
| Ollama | ~4 GB | 11434 | LLM Datenextraktion |
| OCR-API | ~256 MB | 3001 | Orchestrierung |
| PDF-Service | ~1 GB | 3002 | PDF-Generierung |
| Email-Service | ~256 MB | 3003 | E-Mail-Versand & IMAP-Posteingang |
| Prometheus | ~256 MB | 9090 | Metriken-Sammlung |
| Grafana | ~256 MB | 3100 | Dashboards & Visualisierung |

---

## 🚀 Deployment

### Production Build
```bash
npm run build
npm run preview  # Lokale Preview
```

### Docker Deployment (empfohlen)

Alle Services werden als Container-Images über GitHub Container Registry (GHCR) bereitgestellt. Bei jedem Release (`v*.*.*` Tag) werden 4 Images automatisch gebaut und gepusht:

| Image | Beschreibung |
|-------|-------------|
| `ghcr.io/lemaba/skipper-eur/frontend` | Nginx + React Frontend |
| `ghcr.io/lemaba/skipper-eur/pdf-service` | PDF-Generierung & ZUGFeRD |
| `ghcr.io/lemaba/skipper-eur/email-service` | E-Mail-Versand & IMAP |
| `ghcr.io/lemaba/skipper-eur/ocr-service` | OCR Beleg-Erkennung |

#### Schnellstart mit Release-Paket
```bash
# Download deployment package
wget https://github.com/LeMaBa/Skipper-EUR/releases/latest/download/skipper-eur-<VERSION>.tar.gz

# Extract
tar -xzf skipper-eur-<VERSION>.tar.gz

# Configure
cp .env.example .env
# .env bearbeiten (Supabase Credentials, Encryption Key etc.)

# Start (alle Services)
VERSION=<VERSION> docker compose up -d
```

#### Manuell mit docker-compose.prod.yml
```bash
# Images pullen
VERSION=1.0.0 docker compose -f docker-compose.prod.yml pull

# Starten
VERSION=1.0.0 docker compose -f docker-compose.prod.yml up -d

# Logs prüfen
docker compose -f docker-compose.prod.yml logs -f

# Update auf neue Version
VERSION=1.1.0 docker compose -f docker-compose.prod.yml pull
VERSION=1.1.0 docker compose -f docker-compose.prod.yml up -d
```

Die `VERSION` Environment-Variable steuert welches Image-Tag verwendet wird (default: `latest`).

### Weitere Plattformen (nur Frontend)

#### Vercel
1. GitHub Repository verbinden
2. Framework: **Vite**
3. Environment Variables hinzufügen
4. Deploy

#### Netlify
1. Repository verbinden
2. Build command: `npm run build`
3. Publish directory: `dist`
4. Environment Variables hinzufügen

---

## 📁 Projekt-Struktur

```
skipper-eur/
├── src/
│   ├── components/          # React Komponenten
│   │   ├── auth/           # Login, Protected Routes
│   │   ├── customers/      # Kundenverwaltung
│   │   ├── dashboard/      # Dashboard Widgets (StatsGrid, RevenueChart, CashflowForecast, TopCustomers, ...)
│   │   ├── dunning/        # Mahnwesen (Button, Dialog, Historie, Settings)
│   │   ├── einvoice/       # E-Rechnung (EInvoiceSettingsForm)
│   │   ├── email/          # E-Mail (SMTP + IMAP Settings)
│   │   ├── expenses/       # Ausgaben-Komponenten
│   │   ├── inbox/          # IMAP-Posteingang (InboxList)
│   │   ├── income/         # Einnahmen-Komponenten
│   │   ├── invoices/       # Rechnungs-Komponenten
│   │   ├── quotes/         # Angebots-Komponenten (QuoteForm, QuoteList)
│   │   ├── layout/         # Sidebar, MobileHeader, Navigation (Bottom Bar)
│   │   ├── settings/       # Einstellungen
│   │   ├── setup/          # Setup-Dialog
│   │   └── shared/         # Wiederverwendbare UI-Komponenten (OfflineBanner, ...)
│   ├── context/            # React Context (App, Auth, Sidebar, Theme)
│   ├── lib/                # Supabase Client
│   ├── pages/              # Seiten-Komponenten
│   ├── services/           # API Services
│   │   ├── authService.js
│   │   ├── customerService.js
│   │   ├── dunningService.js
│   │   ├── eInvoiceImportService.js # E-Rechnung Import (ZUGFeRD/XRechnung)
│   │   ├── eInvoiceService.js  # E-Rechnung Validierung & XRechnung-Download
│   │   ├── expenseService.js
│   │   ├── inboxService.js     # IMAP-Posteingang API Client
│   │   ├── incomeService.js
│   │   ├── invoiceService.js
│   │   ├── invoicePdfService.js
│   │   ├── ocrService.js   # OCR Integration
│   │   ├── quoteService.js    # Angebote CRUD + convertToInvoice
│   │   ├── quotePdfService.js # Angebots-PDF (Backend + pdfMake Fallback)
│   │   ├── settingsService.js
│   │   ├── statsService.js
│   │   └── storageService.js
│   ├── utils/              # Hilfsfunktionen
│   ├── App.jsx             # Root Component
│   └── main.jsx            # Entry Point
├── pdf-service/             # PDF Backend (Docker)
│   ├── src/
│   │   ├── routes/
│   │   │   ├── pdf.js             # API Routes (generate, archive, xrechnung)
│   │   │   └── einvoice.js        # E-Rechnung Import Route (parse)
│   │   ├── services/
│   │   │   ├── pdfGenerator.js     # Puppeteer PDF + ZUGFeRD
│   │   │   ├── zugferdService.js   # XML-Generierung + PDF/A-3b Embedding
│   │   │   └── eInvoiceParser.js   # E-Rechnung XML-Extraktion + Parsing (CII/UBL)
│   │   └── templates/
│   │       ├── default.html         # Rechnungs-HTML-Template
│   │       └── zugferd-basic.xml    # EN 16931 BASIC XML-Template
│   └── package.json
├── email-service/             # Email Backend (Docker)
│   ├── src/
│   │   ├── routes/
│   │   │   ├── email.js           # SMTP E-Mail-Versand Routes
│   │   │   └── inbox.js           # IMAP-Posteingang Routes
│   │   ├── services/
│   │   │   ├── emailSender.js     # Nodemailer E-Mail-Versand
│   │   │   ├── imapClient.js      # IMAP-Verbindung & Nachrichtenabruf
│   │   │   └── imapPoller.js      # Automatisches IMAP-Polling
│   │   └── utils/
│   │       ├── encryption.js      # AES-256-GCM Verschluesselung
│   │       └── validation.js      # SMTP/IMAP Config Validierung
│   └── package.json
├── ocr-service/            # OCR Backend (Docker)
│   ├── Dockerfile
│   ├── package.json
│   ├── index.js            # Express API
│   └── prompts/
│       └── extract-receipt.txt
├── shared/
│   └── observability/         # Shared Observability Package
│       ├── package.json
│       ├── index.js           # Re-Export aller Module
│       ├── logger.js          # Pino Logger Factory
│       ├── metrics.js         # Prometheus Metrics Factory
│       ├── middleware.js      # Express Middleware (RequestID, Logging, Metrics, Error)
│       └── healthCheck.js     # Health-Check Builder
├── monitoring/                # Prometheus & Grafana Config
│   ├── prometheus.yml
│   └── grafana/
│       ├── provisioning/
│       │   ├── datasources/
│       │   └── dashboards/
│       └── dashboards/
│           └── skipper-overview.json
├── supabase-migrations/    # SQL Migrationen
├── public/                 # Statische Assets & PWA-Icons
├── docker-compose.yml      # Docker Services (lokale Entwicklung)
├── docker-compose.prod.yml # Docker Services (Production, GHCR Images)
├── .env                    # Environment Variables (nicht in Git!)
├── package.json
├── vite.config.js
└── tailwind.config.js
```

---

## 🗄️ Datenbank-Schema

### Haupttabellen

#### `income` - Einnahmen
- `id` (UUID, PK)
- `user_id` (UUID, FK → auth.users)
- `date` (DATE)
- `description` (TEXT) - Auftraggeber
- `occasion` (TEXT) - Törn/Anlass
- `amount` (DECIMAL)
- `file_path` (TEXT) - Zahlungsnachweis
- `file_name` (TEXT)
- `invoice_id` (UUID, FK → invoices) - Optional, bei Rechnung
- `created_at`, `updated_at` (TIMESTAMPTZ)

#### `expenses` - Ausgaben
- `id` (UUID, PK)
- `user_id` (UUID, FK → auth.users)
- `date` (DATE)
- `description` (TEXT)
- `category` (TEXT) - Treibstoff, Hafen, etc.
- `receipt_no` (TEXT) - Belegnummer
- `amount` (DECIMAL)
- `file_path` (TEXT) - Beleg
- `file_name` (TEXT)
- `created_at`, `updated_at` (TIMESTAMPTZ)

#### `invoices` - Rechnungen
- `id` (UUID, PK)
- `user_id` (UUID, FK → auth.users)
- `customer_id` (UUID, FK → customers)
- `invoice_number` (TEXT, unique)
- `invoice_date` (DATE)
- `due_date` (DATE)
- `status` (TEXT) - draft, sent, paid, cancelled
- `subtotal` (DECIMAL)
- `tax_rate` (DECIMAL)
- `tax_amount` (DECIMAL)
- `total_amount` (DECIMAL)
- `greeting` (TEXT) - Individuelles Anschreiben
- `notes` (TEXT)
- `terms` (TEXT) - Zahlungsbedingungen
- `locked` (BOOLEAN) - Nach Versendung gesperrt
- `invoice_hash` (TEXT) - SHA-256 Hash
- `pdf_path` (TEXT) - Archiviertes PDF
- `buyer_reference` (TEXT) - Bestellnummer des Kaeufers (BT-13, E-Rechnung)
- `leitweg_id` (TEXT) - Leitweg-ID fuer Behoerden (BT-10, B2G)
- `e_invoice_format` (TEXT) - 'zugferd', 'xrechnung' oder null
- `created_at`, `updated_at` (TIMESTAMPTZ)

#### `invoice_items` - Rechnungspositionen
- `id` (UUID, PK)
- `invoice_id` (UUID, FK → invoices)
- `description` (TEXT)
- `quantity` (DECIMAL)
- `unit_price` (DECIMAL)
- `total` (DECIMAL)
- `sort_order` (INTEGER)

#### `customers` - Kunden
- `id` (UUID, PK)
- `user_id` (UUID, FK → auth.users)
- `customer_number` (TEXT, unique) - Auto-generiert
- `name` (TEXT)
- `company` (TEXT, optional)
- `address` (TEXT)
- `postal_code` (TEXT)
- `city` (TEXT)
- `email` (TEXT)
- `phone` (TEXT)
- `ust_id` (TEXT) - USt-IdNr. fuer E-Rechnungen
- `created_at`, `updated_at` (TIMESTAMPTZ)

#### `settings` - Benutzer-Einstellungen
- `id` (UUID, PK)
- `user_id` (UUID, FK → auth.users, unique)
- `year` (INTEGER) - Geschäftsjahr
- `name` (TEXT)
- `address` (TEXT)
- `postal_code`, `city`, `country` (TEXT)
- `tax_number` (TEXT)
- `phone`, `email`, `website` (TEXT)
- `bank_name`, `iban`, `bic` (TEXT)
- `small_business_limit` (DECIMAL, default 100000)
- `setup_completed` (BOOLEAN, default false)
- `e_invoice_enabled` (BOOLEAN, default false) - E-Rechnung standardmaessig aktivieren
- `e_invoice_default_profile` (TEXT, default 'BASIC') - ZUGFeRD-Profil
- `created_at`, `updated_at` (TIMESTAMPTZ)

#### `dunning_levels` - Mahnstufen-Konfiguration
- `id` (UUID, PK)
- `user_id` (UUID, FK → auth.users)
- `level` (INTEGER, 1-3) - Mahnstufe
- `label` (TEXT) - Bezeichnung (Zahlungserinnerung, Mahnung, Letzte Mahnung)
- `description` (TEXT)
- `fee_amount` (DECIMAL) - Mahngebühr
- `payment_deadline_days` (INTEGER) - Zahlungsfrist in Tagen
- `created_at`, `updated_at` (TIMESTAMPTZ)
- UNIQUE(user_id, level)

#### `dunning_history` - Mahnhistorie
- `id` (UUID, PK)
- `user_id` (UUID, FK → auth.users)
- `invoice_id` (UUID, FK → invoices)
- `dunning_level` (INTEGER, 1-3) - Versendete Mahnstufe
- `fee_amount` (DECIMAL) - Snapshot der Mahngebühr
- `new_deadline` (DATE) - Neue Zahlungsfrist
- `email_log_id` (UUID, FK → email_logs) - Verknüpfung zum E-Mail-Log
- `notes` (TEXT)
- `sent_at` (TIMESTAMPTZ)
- `created_at` (TIMESTAMPTZ)
- UNIQUE(invoice_id, dunning_level)

#### `inbox_messages` - IMAP-Posteingang
- `id` (UUID, PK)
- `user_id` (UUID, FK → auth.users)
- `message_uid` (TEXT) - IMAP UID (Deduplizierung)
- `from_address` (TEXT) - Absender-E-Mail
- `from_name` (TEXT) - Absender-Name
- `subject` (TEXT) - Betreff
- `date` (TIMESTAMPTZ) - E-Mail-Datum
- `body_text` (TEXT) - Klartext-Auszug (max 2000 Zeichen)
- `attachments` (JSONB) - Anhaenge mit Parse-Ergebnissen
- `status` (TEXT) - new, imported, dismissed
- `parsed_expense_data` (JSONB) - Bestes Parse-Ergebnis
- `imported_expense_id` (UUID) - Verknuepfung zur Ausgabe
- `message_id` (TEXT) - RFC Message-ID Header
- `created_at`, `updated_at` (TIMESTAMPTZ)
- UNIQUE(user_id, message_uid)

#### `quotes` - Angebote
- `id` (UUID, PK)
- `user_id` (UUID, FK → auth.users)
- `customer_id` (UUID, FK → customers)
- `quote_number` (TEXT, unique) - Format: AN-YYYY-NNNN
- `quote_date` (DATE)
- `validity_date` (DATE) - Gültig bis
- `status` (TEXT) - draft, sent, accepted, declined, expired, converted
- `subtotal` (DECIMAL)
- `tax_rate` (DECIMAL)
- `tax_amount` (DECIMAL)
- `total_amount` (DECIMAL)
- `greeting` (TEXT) - Individuelles Anschreiben
- `notes` (TEXT)
- `terms` (TEXT) - Bedingungen
- `template_id` (UUID) - PDF-Template
- `converted_invoice_id` (UUID, FK → invoices) - Verknüpfung zur erstellten Rechnung
- `created_at`, `updated_at` (TIMESTAMPTZ)

#### `quote_items` - Angebotspositionen
- `id` (UUID, PK)
- `quote_id` (UUID, FK → quotes)
- `description` (TEXT)
- `quantity` (DECIMAL)
- `unit_price` (DECIMAL)
- `total` (DECIMAL)
- `sort_order` (INTEGER)

#### `invoice_audit_log` - Änderungsprotokoll (GoBD)
- `id` (UUID, PK)
- `invoice_id` (UUID, FK → invoices)
- `user_id` (UUID, FK → auth.users)
- `action` (TEXT) - created, updated, status_changed, etc.
- `old_values`, `new_values` (JSONB)
- `changes_summary` (TEXT)
- `ip_address` (INET)
- `user_agent` (TEXT)
- `created_at` (TIMESTAMPTZ)

### Views

#### `invoice_audit_trail`
Sichere View für Audit Trail (ohne auth.users JOIN)
- Zeigt nur `user_id` statt Email (Security)
- Mit Rechnungsnummer für bessere Lesbarkeit

---

## 🔐 Sicherheit

### Row Level Security (RLS)
Alle Tabellen haben RLS aktiviert mit Policies:
- User sehen **nur ihre eigenen Daten**
- Basiert auf `auth.uid()` - nicht manipulierbar
- Automatische Filterung auf DB-Ebene

### Storage Security
- **Private Buckets** - nur für authentifizierte User
- **User-Isolation**: `{user_id}/{type}/{file}`
- **Dateityp-Validierung**: Nur JPG, PNG, HEIC, PDF
- **Größen-Limit**: 10 MB pro Datei
- **Signierte URLs** für temporären Zugriff (1 Stunde)

### Audit Trail
- **Alle Änderungen** werden protokolliert
- **Unveränderbar** - Logs können nicht gelöscht werden
- **SHA-256 Hashes** für Rechnungsintegrität
- **GoBD-konform** für deutsche Buchhaltung

### Auth Security
- **Supabase Auth** - Battle-tested
- **Email/Passwort** mit Validierung
- **JWT Tokens** - automatisches Refresh
- **Session Management** - 7 Tage Standard
- **Kein auth.users Exposure** in Views

---

## 💡 Nutzung

### Erster Login
1. **Registrieren** auf Login-Seite
2. **Setup-Dialog** erscheint automatisch
3. **Stammdaten eingeben** (oder überspringen)
4. **Dashboard** wird angezeigt

### Workflow
1. **Kunden anlegen** (optional, aber empfohlen)
2. **Angebot erstellen** mit Positionen und Gültigkeitsdatum
3. **Angebot versenden** per E-Mail oder PDF-Download
4. **Bei Zusage**: Status → "Angenommen" → **"In Rechnung umwandeln"**
5. **Rechnung** wird automatisch mit den Positionen des Angebots erstellt
6. **Status auf "Versendet"** setzen → Rechnung wird gesperrt
7. **Bei Zahlungseingang**: Status → "Bezahlt" + Zahlungsnachweis hochladen
8. **Einnahme wird automatisch erstellt**
9. **Ausgaben erfassen** mit Belegen
10. **Dashboard** zeigt Übersicht
11. **Jahresende**: EÜR als PDF exportieren

### Kleinunternehmer-Regelung
- **Steuersatz auf 0% setzen** bei Rechnungserstellung
- **Hinweis automatisch auf PDF**: "Gemäß §19 UStG wird keine Umsatzsteuer berechnet"
- **Grenze überwachen**: Dashboard zeigt Warnung bei Überschreitung

---

## 🆘 Support & Dokumentation

### Häufige Fragen

**Q: Kann ich alte Rechnungen nachträglich ändern?**
A: Nein, gesperrte Rechnungen (Status "Versendet" oder höher) sind GoBD-konform unveränderbar. Nur der Status kann noch geändert werden.

**Q: Wo werden meine Daten gespeichert?**
A: In Supabase (PostgreSQL) in der EU-Region (Frankfurt). Backups werden täglich erstellt.

**Q: Kann ich mehrere Jahre verwalten?**
A: Ja, über Einstellungen → Geschäftsjahr kannst du zwischen Jahren wechseln. Alle Daten bleiben erhalten.

**Q: Funktioniert die App offline?**
A: Die App ist als PWA installierbar und cached die App-Shell (HTML, CSS, JS) für schnelles Laden. Für Datenoperationen wird eine Internetverbindung benötigt – bei fehlender Verbindung wird ein Offline-Hinweis angezeigt.

**Q: Kann ich meine Daten exportieren?**
A: Ja, über Settings → Manuelles Backup kannst du alle Daten als CSV/JSON exportieren.

---

## 📝 Changelog

### Version 3.0 (2026-02-09)
- ✨ **Observability & Monitoring** - Strukturiertes Logging, Metriken und Dashboards
- ✨ Shared Observability Package (@skipper/observability) mit Pino, prom-client
- ✨ Strukturiertes JSON-Logging mit Request-IDs und Log-Level-Konfiguration
- ✨ Prometheus-Metriken fuer alle Services (HTTP + Business-Metriken)
- ✨ React Error Boundary mit automatischem Remote-Reporting
- ✨ Web Vitals Monitoring (LCP, FID, CLS)
- ✨ Prometheus + Grafana in Docker-Compose (Ports 9090/3100)
- ✨ Vorkonfiguriertes Grafana-Dashboard (Service Health, Latenz, Business Metrics)
- ✨ Erweiterte Health-Checks mit Dependency-Status
- ✨ Frontend Log-Endpoint mit Rate-Limiting (/api/logs)
- 🔧 Alle Backend-Services von console.log auf Pino migriert

### Version 2.9 (2026-02-06)
- ✨ **Angebote & Kostenvoranschläge** - Kompletter Workflow: Angebot erstellen → versenden → in Rechnung umwandeln
- ✨ Angebots-CRUD mit Kunde, Positionen, Steuersatz, Gültigkeitsdatum und Bedingungen
- ✨ Status-Workflow: Entwurf → Versendet → Angenommen/Abgelehnt/Abgelaufen → Umgewandelt
- ✨ **In Rechnung umwandeln** - Angenommene Angebote per Klick in Rechnung konvertieren
- ✨ Angebots-PDF mit eigenen Labels ("ANGEBOT", "Angebots-Nr.", "Gültig bis")
- ✨ Dynamische Template-Labels im PDF-Backend (documentType Parameter)
- ✨ pdfMake-Fallback für Angebots-PDFs (Client-seitig)
- ✨ E-Mail-Versand von Angeboten
- ✨ Navigation: "Angebote" in Sidebar (Verwaltung) und Mobile Mehr-Menü
- ✨ DB: quotes + quote_items Tabellen mit RLS und Auto-Nummer (AN-YYYY-NNNN)

### Version 2.8 (2026-02-06)
- ✨ **Dashboard & Analytics** - Erweiterte Finanzübersicht mit Charts und Prognosen
- ✨ Vorjahr-Trends in StatCards (Einnahmen, Ausgaben, Gewinn mit %-Pfeilen)
- ✨ Kumulierter Umsatz & Gewinn (AreaChart mit Einnahmen, Ausgaben, Gewinn)
- ✨ Vorjahr-Toggle im monatlichen Verlauf (halbtransparente Vergleichsbalken)
- ✨ Cashflow-Prognose (Ist-Linie + gestrichelte 3-Monats-Prognose aus offenen Rechnungen)
- ✨ Top 5 Kunden nach Umsatz (mit Rechnungsanzahl und Fortschrittsbalken)
- ✨ Neues Dashboard-Layout: StatsGrid → QuickActions → RevenueChart → Charts-Grid → Forecast + TopCustomers

### Version 2.7 (2026-02-06)
- ✨ **Sidebar-Navigation** - Horizontale Tabs durch einklappbare Sidebar ersetzt (Desktop)
- ✨ Desktop: Gruppierte Navigation (Hauptbereich, Verwaltung, Extras) mit Section-Labels
- ✨ Einklappbar (240px ↔ 64px) mit Smooth Transition, Zustand per localStorage persistent
- ✨ Sidebar-Footer: Einstellungen, Dark Mode Toggle, User-Info und Logout
- ✨ Collapsed: Nur Icons mit Tooltips
- ✨ Mobile: Schlanker Header (Logo + Avatar → Settings) + Bottom Bar (4 + Mehr-Menü)
- 🗑️ Header + UserMenu-Dropdown entfernt, Funktionalitaet in Sidebar integriert

### Version 2.6 (2026-02-06)
- ✨ **IMAP-Posteingang** - Rechnungen per E-Mail empfangen und automatisch verarbeiten
- ✨ IMAP-Konfiguration in Einstellungen (E-Mail-Tab) mit Verbindungstest
- ✨ Manueller Abruf und automatisches Polling (konfigurierbares Intervall)
- ✨ PDF/XML-Anhaenge automatisch ueber E-Rechnung-Parser verarbeiten
- ✨ Dedizierte Posteingang-Seite mit Review-Queue und Status-Filter
- ✨ Erkannte Rechnungsdaten als Vorschau in der Nachricht
- ✨ Import als Ausgabe mit einem Klick (Formular-Vorausfuellung)
- ✨ Deduplizierung (gleiche E-Mails werden nicht doppelt gespeichert)
- ✨ Neue Navigation: "Posteingang" nach "Ausgaben" (Desktop + Mobile)
- 🔧 Docker: email-service → pdf-service Kommunikation fuer Anhang-Parsing

### Version 2.5 (2026-02-06)
- ✨ **E-Rechnung Import** - Eingehende ZUGFeRD-PDFs und XRechnung-XML als Ausgabe erfassen
- ✨ XML-Extraktion aus ZUGFeRD/Factur-X PDFs (EmbeddedFiles + AF Array)
- ✨ CII- und UBL-XML-Parsing mit fast-xml-parser
- ✨ Import-Dialog mit Drag & Drop, Daten-Vorschau und Positions-Anzeige
- ✨ Duplikat-Erkennung bei bereits vorhandener Beleg-Nr.
- ✨ Formular-Vorausfuellung mit erkannten Rechnungsdaten
- ✨ Neue API-Route `POST /api/einvoice/parse` im PDF-Service

### Version 2.4 (2026-02-05)
- ✨ **E-Rechnung (ZUGFeRD / XRechnung)** - Gesetzeskonforme elektronische Rechnungen nach EN 16931
- ✨ ZUGFeRD 2.2 / Factur-X BASIC-Profil (PDF/A-3b mit eingebettetem XML)
- ✨ XRechnung-Export (reines XML fuer B2G/Behoerden)
- ✨ Opt-in pro Rechnung mit globalem Default in Einstellungen
- ✨ Neue Felder: Kunden-USt-IdNr., Bestellnummer (BT-13), Leitweg-ID (BT-10)
- ✨ Pflichtfeld-Validierung fuer alle EN 16931 Felder
- ✨ Steuer-Kategorie-Mapping (Standard/Kleinunternehmer)
- ✨ ZUGFeRD/XRechnung-Badges in Rechnungsliste
- ✨ Download-Dropdown mit format-spezifischen Optionen
- ✨ Neuer Settings-Tab "E-Rechnung" mit Pflichtfeld-Pruefung
- 🔧 pdf-lib Integration fuer PDF/A-3b Konvertierung

### Version 2.3 (2026-02-05)
- ✨ **Mahnwesen** - 3-stufiges Mahnsystem mit konfigurierbaren Gebühren
- ✨ Manueller Mahnversand per Button bei überfälligen Rechnungen
- ✨ Mahngebühren-Konfiguration in Einstellungen (neuer Tab "Mahnwesen")
- ✨ Mahnhistorie pro Rechnung mit E-Mail-Status
- ✨ Dashboard-Widget "Offene Mahnungen"
- ✨ E-Mail-Template mit eskalierendem Ton (3 Stufen)
- ✨ GoBD-konforme Gebührentrennung (Rechnung bleibt unverändert)
- ✨ Audit Trail: Mahnungen werden protokolliert

### Version 2.2 (2026-02-05)
- ✨ **Progressive Web App (PWA)** - App installierbar auf allen Geräten
- ✨ Service Worker mit Precaching (Workbox) für schnelles Laden
- ✨ Runtime-Caching für Supabase API-Aufrufe
- ✨ Offline-Banner bei fehlender Internetverbindung
- ✨ Auto-Update mit Benutzer-Prompt bei neuer Version
- ✨ iOS-Support (apple-touch-icon, Meta-Tags)

### Version 2.1 (2026-02-03)
- ✨ **OCR Beleg-Erkennung** - Automatische Datenextraktion aus Kassenbon-Fotos
- ✨ PaddleOCR + Ollama Integration (selbst-gehostet)
- ✨ "Scannen"-Button in Ausgaben- und Einnahmen-Formularen
- ✨ Auto-Fill von Datum, Betrag, Beschreibung und Kategorie

### Version 2.0 (2026-02-03)
- ✨ Individuelles Anschreiben für Rechnungen
- ✨ Setup-Dialog für neue User
- 🎨 Verbesserter PDF-Footer mit strukturierten Headers
- 🎨 PDF-Header Styling (schwarz statt blau)
- 🔧 Einnahmen-Liste: Direkte PDF-Vorschau für Rechnungen
- 🔒 Security-Fix: invoice_audit_trail ohne auth.users Exposure

### Version 1.0 (2026-02-02)
- 🎉 Initial Release
- ✅ Vollständige Einnahmen-/Ausgabenverwaltung
- ✅ Rechnungsverwaltung mit Kunden
- ✅ PDF-Export
- ✅ GoBD-konformes Audit Trail
- ✅ Supabase Backend
- ✅ Dark Mode
- ✅ Responsive Design

---

## 📜 Lizenz

Proprietär - Alle Rechte vorbehalten.

---

## 👤 Autor

Entwickelt für selbstständige Skipper zur Vereinfachung der Buchhaltung.

---

## 🙏 Acknowledgments

- **Supabase** - Backend-as-a-Service
- **Tailwind CSS** - UI Framework
- **pdfmake** - PDF-Generierung (Client-side)
- **pdf-lib** - PDF/A-3b Konvertierung & ZUGFeRD-Embedding
- **fast-xml-parser** - XML-Parsing fuer E-Rechnung Import
- **ImapFlow** - IMAP-Client fuer Posteingang
- **Recharts** - Chart-Bibliothek (AreaChart, BarChart, PieChart)
- **Lucide** - Icon Library
- **React Team** - UI Framework
- **Workbox** - Service Worker Tooling
