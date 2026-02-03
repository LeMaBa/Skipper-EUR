# Skipper EÜR Web-App

Eine moderne Cloud-basierte Web-Anwendung zur Verwaltung der Einnahmen-Überschuss-Rechnung (EÜR) für Skipper-Gewerbe.

## 🌟 Features

### ✅ Authentifizierung & Datensicherheit
- ✓ **Supabase Authentication** - Sicheres Login-System
- ✓ **Multi-User Support** - Jeder Nutzer hat eigene Daten
- ✓ **Row Level Security** - Daten sind strikt getrennt
- ✓ **Cloud-basiert** - Von überall erreichbar

### ✅ Einnahmen-Verwaltung
- ✓ Liste mit Sortierung und Suche
- ✓ Formular zum Erstellen und Bearbeiten
- ✓ Löschen mit Bestätigungsdialog
- ✓ Zusammenfassung mit Gesamtsumme
- ✓ **Beleg-Upload** - Fotos/PDFs hochladen und verwalten

### ✅ Ausgaben-Verwaltung
- ✓ Liste mit Sortierung, Suche und Kategorie-Filter
- ✓ Formular mit automatischer Beleg-Nr. Generierung
- ✓ Kategoriesystem mit farbigen Badges
- ✓ Zusammenfassung nach Kategorien
- ✓ **Beleg-Upload** - Rechnungen und Quittungen hochladen

### ✅ Dashboard & Visualisierung
- ✓ **Statistik-Karten**
  - Einnahmen, Ausgaben, Gewinn/Verlust
  - Kleinunternehmer-Status (% der Grenze)
  - Anzahl der Buchungen

- ✓ **Charts mit Recharts**
  - Kreisdiagramm: Ausgaben nach Kategorie
  - Balkendiagramm: Monatlicher Verlauf

- ✓ **Schnellaktionen**
  - Buttons zum direkten Hinzufügen von Einnahmen/Ausgaben

### ✅ Export-Funktionen
- ✓ **CSV-Export** - Excel/Google Sheets kompatibel
- ✓ **Excel-Export** - Formatierte .xlsx mit mehreren Tabellenblättern
- ✓ **PDF-Export** - Professionelle EÜR als druckfertiges PDF
- ✓ **Backup-Funktion** - Alle Daten exportieren

### ✅ Einstellungen
- ✓ Persönliche Daten (Name, Steuernummer)
- ✓ Geschäftsjahr-Auswahl
- ✓ Kleinunternehmer-Grenze konfigurierbar
- ✓ Manuelles Backup erstellen

### ✅ Dark Mode
- ✓ **Vollständiger Dark Mode** - Alle Komponenten unterstützt
- ✓ **System-Präferenz Detection** - Respektiert OS Theme
- ✓ **Toggle Button** im Header für schnelles Wechseln
- ✓ **Persistenz** - Deine Wahl wird gespeichert
- ✓ **Smooth Transitions** - Sanfte Farbübergänge

### ✅ Deployment & DevOps
- ✓ **Docker Support** - Einfaches Deployment mit Docker/Docker Compose
- ✓ **GitHub Actions CI/CD** - Automatische Tests und Builds
- ✓ **Security Scanning** - Trivy & Gitleaks Integration
- ✓ **Multi-Platform** - Docker Images für AMD64 & ARM64

## 🚀 Technologie-Stack

### Frontend
- **Framework:** React 18 + Vite
- **Styling:** Tailwind CSS mit Dark Mode Support
- **Charts:** Recharts
- **Icons:** Lucide React
- **Routing:** React Router v6
- **Export:** XLSX Library + pdfmake

### Backend & Infrastruktur
- **Database:** Supabase PostgreSQL (Cloud)
- **Authentication:** Supabase Auth
- **File Storage:** Supabase Storage
- **Security:** Row Level Security (RLS)
- **API:** Supabase REST API
- **Deployment:** Docker + Nginx

### DevOps
- **Container:** Docker & Docker Compose
- **CI/CD:** GitHub Actions
- **Security:** Trivy, Gitleaks, Dependabot
- **Registry:** GitHub Container Registry (ghcr.io)

## 📦 Installation & Start

### Voraussetzungen
- Node.js 20+ und npm
- Supabase Account (kostenlos unter [supabase.com](https://supabase.com))

### 1. Supabase Projekt erstellen

1. Gehe zu [supabase.com](https://supabase.com) und erstelle ein neues Projekt
2. Wähle Region: **Europe (Frankfurt)** für DSGVO-Konformität
3. Notiere dir:
   - **Project URL** (z.B. `https://xxxxx.supabase.co`)
   - **anon/public key** (findet man unter Settings → API)

### 2. Datenbank Schema einrichten

1. Öffne **SQL Editor** in Supabase Dashboard
2. Führe das Schema aus `supabase-schema.sql` aus
3. Erstelle den **Storage Bucket** unter Storage → "receipts" (privat)

### 3. Lokale Installation

```bash
# Repository klonen
git clone https://github.com/dein-username/skipper-eur.git
cd skipper-eur

# Dependencies installieren
npm install

# Environment Variables erstellen
cp .env.example .env

# .env bearbeiten und Supabase Credentials einfügen
# VITE_SUPABASE_URL=https://xxxxx.supabase.co
# VITE_SUPABASE_ANON_KEY=eyJhbGc...

# Development Server starten
npm run dev
```

Die App läuft dann unter: `http://localhost:5173`

### 4. Docker Deployment (optional)

```bash
# Build & Start mit Docker Compose
docker-compose up -d

# App läuft auf http://localhost:3000
```

Siehe [DOCKER.md](DOCKER.md) für Details.

## 🎨 Dark Mode

Dark Mode ist vollständig integriert! Siehe [DARKMODE.md](DARKMODE.md) für Details zur Implementierung und Verwendung.

**Features:**
- 🌓 Toggle Button im Header
- 🔄 System-Präferenz Detection
- 💾 LocalStorage Persistence
- ⚡ Smooth Transitions
- 🎨 Konsistentes Design in allen Komponenten

## 📖 Verwendung

### 1. Erste Schritte

1. Öffne die App im Browser
2. **Registriere** einen neuen Account oder **Melde dich an**
3. Gehe zu **Einstellungen** und konfiguriere:
   - Deinen Namen
   - Deine Steuernummer
   - Das Geschäftsjahr
   - Die Kleinunternehmer-Grenze

### 2. Einnahmen verwalten

- Klicke auf **"Einnahmen"** in der Navigation
- Füge eine neue Einnahme hinzu mit:
  - Datum des Zahlungseingangs
  - Auftraggeber/Beschreibung
  - Törn/Anlass
  - Betrag in Euro
  - **Optional:** Beleg/Rechnung hochladen (Foto oder PDF)
- Bearbeite oder lösche Einnahmen über die Aktions-Buttons
- **Lade Belege herunter** mit dem Download-Button

### 3. Ausgaben verwalten

- Klicke auf **"Ausgaben"** in der Navigation
- Füge eine neue Ausgabe hinzu mit:
  - Datum der Zahlung
  - Beschreibung
  - Kategorie (z.B. Fortbildung, Reisekosten, etc.)
  - Beleg-Nr. (wird automatisch generiert)
  - Betrag in Euro
  - **Optional:** Rechnung/Quittung hochladen
- Filtere nach Kategorien oder suche nach Beschreibung

### 4. Dashboard nutzen

Das Dashboard zeigt dir:
- Übersicht über Einnahmen, Ausgaben und Gewinn
- Kleinunternehmer-Status (% der 100.000€ Grenze)
- Ausgaben-Verteilung nach Kategorien (Kreisdiagramm)
- Monatlicher Verlauf (Balkendiagramm)
- Schnellaktionen zum direkten Hinzufügen

### 5. Daten exportieren

1. Klicke auf **"Export"** im Header
2. Wähle das Format:
   - **CSV:** Für Excel, Google Sheets, etc.
   - **Excel:** Formatierte .xlsx-Datei mit Tabellenblättern
   - **PDF:** Professionelle EÜR als druckfertiges Dokument
3. Die Datei wird automatisch heruntergeladen

### 6. Dark Mode verwenden

- Klicke auf das **🌙 Moon Icon** (Light Mode) oder **☀️ Sun Icon** (Dark Mode) im Header
- Der Dark Mode wird automatisch aktiviert, wenn dein Betriebssystem auf Dark Mode eingestellt ist
- Deine Wahl wird gespeichert und beim nächsten Besuch wiederhergestellt

## 📂 Kategorien für Ausgaben

- **Fortbildung** (Blau) - SSS-Prüfung, Seminare, Kurse
- **Reisekosten** (Grün) - Anreise zu Törns, Sprit, Parkgebühren
- **Unterkunft** (Orange) - Hotels, Übernachtungen
- **Arbeitsmittel** (Violett) - Kleidung, Werkzeug, Equipment
- **Versicherung** (Rot) - Berufshaftpflicht, etc.
- **Kleidung (anteilig)** (Pink) - Berufskleidung, anteilig absetzbar
- **Sonstige** (Grau) - Andere betriebliche Ausgaben

## 💾 Datenspeicherung & Sicherheit

### Cloud-Speicherung mit Supabase
- ✅ **PostgreSQL Datenbank** in EU (Frankfurt)
- ✅ **Automatische Backups** (täglich, 7 Tage Retention)
- ✅ **Row Level Security** - Jeder User sieht nur seine eigenen Daten
- ✅ **Verschlüsselte Verbindung** (HTTPS)
- ✅ **DSGVO-konform** (EU-Region)

### Dateiuploads
- ✅ **Supabase Storage** für Belege (max. 10 MB)
- ✅ **Unterstützte Formate:** JPG, PNG, HEIC, PDF
- ✅ **Signierte URLs** für sicheren Zugriff
- ✅ **Automatisches Löschen** beim Entfernen von Buchungen

### Backup-Strategie
- **Automatisch:** Supabase Daily Backups (7 Tage)
- **Manuell:** Regelmäßiger Daten-Export als CSV/Excel
- 💡 **Empfehlung:** Monatlicher Export als lokales Backup

## 🌐 Deployment

### Option 1: Vercel (empfohlen für Production)

```bash
# Vercel CLI installieren
npm i -g vercel

# Deployen
vercel

# Environment Variables in Vercel Dashboard hinzufügen:
# VITE_SUPABASE_URL
# VITE_SUPABASE_ANON_KEY
```

### Option 2: Docker

Siehe [DOCKER.md](DOCKER.md) für Details.

### Option 3: Netlify

```bash
# Build
npm run build

# Deploy dist/ Ordner zu Netlify
# Environment Variables hinzufügen
```

## 🔧 Entwicklung

### Projektstruktur

```
skipper-eur/
├── src/
│   ├── components/
│   │   ├── auth/         # Login, ProtectedRoute
│   │   ├── layout/       # Header, Navigation, Layout
│   │   ├── dashboard/    # Dashboard, Stats, Charts
│   │   ├── income/       # Einnahmen-Komponenten
│   │   ├── expenses/     # Ausgaben-Komponenten
│   │   ├── shared/       # Wiederverwendbare Komponenten
│   │   ├── export/       # Export-Komponenten
│   │   └── settings/     # Einstellungen
│   ├── context/
│   │   ├── AuthContext.jsx       # Auth State Management
│   │   ├── AppContext.jsx        # App State Management
│   │   └── ThemeContext.jsx      # Dark Mode State
│   ├── lib/
│   │   └── supabaseClient.js     # Supabase Client Init
│   ├── services/
│   │   ├── authService.js        # Authentication
│   │   ├── incomeService.js      # Income CRUD
│   │   ├── expenseService.js     # Expense CRUD
│   │   ├── settingsService.js    # Settings CRUD
│   │   ├── statsService.js       # Statistics
│   │   ├── storageService.js     # File Upload/Download
│   │   ├── exportService.js      # CSV/Excel Export
│   │   └── pdfExportService.js   # PDF Generation
│   ├── pages/            # Seiten-Komponenten
│   ├── styles/           # CSS & Dark Mode Classes
│   ├── utils/            # Utility-Funktionen
│   └── App.jsx           # Haupt-App-Komponente
├── .github/
│   └── workflows/        # GitHub Actions CI/CD
├── public/               # Static Assets
├── Dockerfile            # Docker Build
├── docker-compose.yml    # Docker Compose Config
├── nginx.conf           # Nginx Configuration
├── supabase-schema.sql  # Database Schema
└── README.md            # Diese Datei
```

### Verfügbare Scripts

```bash
# Development
npm run dev              # Startet Dev Server (Port 5173)
npm run build           # Production Build
npm run preview         # Preview des Production Builds
npm run lint            # ESLint Code Quality Check

# Docker
docker-compose up -d    # Start mit Docker
docker-compose down     # Stop Docker Container
docker-compose logs -f  # Logs anzeigen
```

### Environment Variables

```env
# .env (für Development)
VITE_SUPABASE_URL=https://xxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGc...

# Weitere Optionen (optional)
VITE_APP_NAME=Skipper EÜR
VITE_APP_VERSION=2.0.0
```

## 🔐 Sicherheit

### Implementierte Security Features
- ✅ **Row Level Security (RLS)** - User-Daten sind strikt getrennt
- ✅ **Supabase Auth** - Sichere Authentifizierung
- ✅ **Signierte URLs** für Datei-Zugriffe (1h gültig)
- ✅ **Input Validation** im Frontend
- ✅ **HTTPS** in Production (automatisch durch Vercel/Netlify)
- ✅ **Security Scanning** (Trivy, Gitleaks) in CI/CD

### Best Practices
- ⚠️ Niemals `.env` in Git committen
- ⚠️ Nur `ANON_KEY` im Frontend verwenden (niemals `SERVICE_ROLE_KEY`)
- ⚠️ RLS Policies für alle Tabellen aktivieren
- ⚠️ Regelmäßige Backups erstellen
- ⚠️ Starke Passwörter verwenden

## 📱 Browser-Kompatibilität

Die App funktioniert in allen modernen Browsern:
- ✅ Chrome/Edge (empfohlen)
- ✅ Firefox
- ✅ Safari
- ✅ Mobile Safari (iOS)
- ✅ Chrome Mobile (Android)
- ⚠️ Internet Explorer wird nicht unterstützt

## 📐 Responsive Design

Die App ist optimiert für:
- 📱 **Mobile** (ab 320px) - Vollständig responsive
- 📱 **Tablet** (ab 768px) - Optimiertes Layout
- 💻 **Desktop** (ab 1024px) - Maximaler Komfort

## 🐛 Troubleshooting

### Login funktioniert nicht
- Prüfe ob Supabase-Credentials korrekt sind
- Schaue in Supabase Dashboard → Authentication → Users
- Email-Bestätigung in Supabase deaktiviert? (Settings → Auth → Providers)

### Datei-Upload schlägt fehl
- Max. 10 MB pro Datei
- Nur JPG, PNG, HEIC, PDF erlaubt
- Prüfe Storage Policies in Supabase

### Dark Mode funktioniert nicht
- Browser-Cache löschen
- Prüfe ob `dark` Klasse auf `<html>` gesetzt wird
- Console für Fehler checken

### Daten werden nicht geladen
- Netzwerk-Tab in Browser DevTools checken
- RLS Policies in Supabase überprüfen
- Console-Logs für Fehler ansehen

## 📚 Weitere Dokumentation

- [DARKMODE.md](DARKMODE.md) - Dark Mode Implementierung
- [DOCKER.md](DOCKER.md) - Docker Deployment Guide
- [.github/WORKFLOWS.md](.github/WORKFLOWS.md) - CI/CD Pipeline Dokumentation
- [.github/SETUP.md](.github/SETUP.md) - GitHub Actions Setup

## 🚀 Roadmap (Optional)

### Nice-to-have Features
- 🔔 Realtime Updates (Supabase Realtime)
- 📊 Erweiterte Analytics
- 📱 Progressive Web App (PWA)
- 🔍 Volltextsuche
- 📧 Email-Benachrichtigungen
- 🌐 Multi-Language Support
- 👥 Team-Features (mehrere User pro Account)
- 📄 Automatische Steuererklärung-Daten

## 🤝 Contributing

Pull Requests sind willkommen! Für größere Änderungen öffne bitte zuerst ein Issue.

## 📄 Lizenz

Dieses Projekt wurde erstellt für private und gewerbliche Nutzung.

## 🙏 Credits

- **Supabase** - Backend Infrastructure
- **Recharts** - Chart Library
- **Tailwind CSS** - Styling
- **Lucide** - Icons
- **pdfmake** - PDF Generation

---

**Viel Erfolg mit deiner EÜR!** ⚓️

**Version 2.0** - Cloud-basiert mit Supabase, Dark Mode & Docker Support
