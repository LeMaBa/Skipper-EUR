# Skipper-EÜR

**Einnahmen-Überschuss-Rechnung für selbstständige Skipper**

Eine moderne Web-Applikation zur Verwaltung von Einnahmen, Ausgaben und Rechnungen für Kleinunternehmer im Skippergewerbe. Entwickelt mit React, Vite und Supabase.

---

## 🚀 Features

### Kernfunktionen

#### 📊 Dashboard
- **Jahresübersicht** mit Einnahmen, Ausgaben und Gewinn
- **Statistik-Karten** für schnelle Übersicht
- **Kategorien-Charts** (Pie Chart für Ausgaben)
- **Monatsverlauf** (Bar Chart für Ein-/Ausgaben)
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

#### 📤 Daten-Export
- **CSV-Export** für Einnahmen und Ausgaben
- **Excel-Export** (XLSX) mit Formatierung
- **PDF-Export** für EÜR-Jahresberichte
- **Vollständiger Backup** (alle Daten als CSV/JSON)

#### 🎨 User Experience
- **Dark Mode** - vollständig implementiert
- **Responsive Design** - funktioniert auf Desktop, Tablet und Mobile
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

---

## 🛠️ Technologie-Stack

### Frontend
- **React 18** - UI Framework
- **Vite** - Build Tool & Dev Server
- **Tailwind CSS** - Utility-First CSS
- **React Router** - Client-Side Routing
- **Lucide React** - Icon Library
- **pdfmake** - PDF-Generierung im Browser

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

### OCR-Services (Docker)
- **PaddleOCR** - Texterkennung aus Bildern
- **Ollama** - Lokales LLM (Llama 3.2) für Datenextraktion
- **OCR-API** - Node.js Service zur Orchestrierung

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
```

### 5. Environment Variables
Erstelle `.env` Datei:

```env
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...
```

**Wichtig:** `.env` zu `.gitignore` hinzufügen!

### 6. Development Server starten
```bash
npm run dev
```

App läuft auf `http://localhost:5173`

### 7. OCR-Services starten (optional)

Für die automatische Beleg-Erkennung:

```bash
# OCR-Services starten
docker-compose up -d paddleocr ollama ocr-api

# Ollama Model herunterladen (einmalig, ca. 2 GB)
docker exec skipper-ollama ollama pull llama3.2

# Status prüfen
curl http://localhost:3001/api/status
```

**Ressourcen-Anforderungen:**
| Service | RAM | Funktion |
|---------|-----|----------|
| PaddleOCR | ~2 GB | Texterkennung |
| Ollama | ~4 GB | LLM Datenextraktion |
| OCR-API | ~256 MB | Orchestrierung |

---

## 🚀 Deployment

### Production Build
```bash
npm run build
npm run preview  # Lokale Preview
```

### Empfohlene Plattformen

#### Vercel (empfohlen)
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
│   │   ├── dashboard/      # Dashboard Widgets
│   │   ├── expenses/       # Ausgaben-Komponenten
│   │   ├── income/         # Einnahmen-Komponenten
│   │   ├── invoices/       # Rechnungs-Komponenten
│   │   ├── layout/         # Header, Navigation
│   │   ├── settings/       # Einstellungen
│   │   ├── setup/          # Setup-Dialog
│   │   └── shared/         # Wiederverwendbare UI-Komponenten
│   ├── context/            # React Context (App, Auth)
│   ├── lib/                # Supabase Client
│   ├── pages/              # Seiten-Komponenten
│   ├── services/           # API Services
│   │   ├── authService.js
│   │   ├── customerService.js
│   │   ├── expenseService.js
│   │   ├── incomeService.js
│   │   ├── invoiceService.js
│   │   ├── invoicePdfService.js
│   │   ├── ocrService.js   # OCR Integration
│   │   ├── settingsService.js
│   │   ├── statsService.js
│   │   └── storageService.js
│   ├── utils/              # Hilfsfunktionen
│   ├── App.jsx             # Root Component
│   └── main.jsx            # Entry Point
├── ocr-service/            # OCR Backend (Docker)
│   ├── Dockerfile
│   ├── package.json
│   ├── index.js            # Express API
│   └── prompts/
│       └── extract-receipt.txt
├── supabase-migrations/    # SQL Migrationen
├── public/                 # Statische Assets
├── docker-compose.yml      # Docker Services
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
- `created_at`, `updated_at` (TIMESTAMPTZ)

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
2. **Rechnung erstellen** mit Positionen
3. **Status auf "Versendet"** setzen → Rechnung wird gesperrt
4. **Bei Zahlungseingang**: Status → "Bezahlt" + Zahlungsnachweis hochladen
5. **Einnahme wird automatisch erstellt**
6. **Ausgaben erfassen** mit Belegen
7. **Dashboard** zeigt Übersicht
8. **Jahresende**: EÜR als PDF exportieren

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
A: Nein, es ist eine Online-Anwendung die eine Internet-Verbindung benötigt.

**Q: Kann ich meine Daten exportieren?**
A: Ja, über Settings → Manuelles Backup kannst du alle Daten als CSV/JSON exportieren.

---

## 📝 Changelog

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
- **pdfmake** - PDF-Generierung
- **Lucide** - Icon Library
- **React Team** - UI Framework
