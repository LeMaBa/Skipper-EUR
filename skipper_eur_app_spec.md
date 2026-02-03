# Skipper EÜR Web-App – Technische Spezifikation

## Projektübersicht

Eine Web-Anwendung zur Verwaltung der Einnahmen-Überschuss-Rechnung (EÜR) für ein Skipper-Gewerbe. Die App ermöglicht das Erfassen von Einnahmen und Ausgaben, die Verwaltung von Belegen und den Export der Daten für die Steuererklärung.

---

## Tech Stack

### Frontend
- **Framework:** React 18+ mit Vite
- **Styling:** Tailwind CSS
- **Charts:** Recharts
- **Icons:** Lucide React
- **State Management:** React useState/useContext (kein Redux nötig)
- **Routing:** React Router v6

### Backend
- **Runtime:** Node.js mit Express
- **Datenbank:** SQLite (für Einfachheit) oder PostgreSQL
- **File Storage:** Lokales Dateisystem oder S3-kompatibel
- **API:** REST API

### Alternativer Stack (Fullstack)
- **Next.js 14** mit App Router
- **Prisma** als ORM
- **SQLite** für lokale Entwicklung

---

## Datenmodell

### Tabelle: `income` (Einnahmen)

| Feld | Typ | Beschreibung |
|------|-----|--------------|
| id | UUID/Integer | Primärschlüssel |
| date | Date | Datum des Zahlungseingangs |
| description | String | Auftraggeber/Beschreibung |
| occasion | String | Törn/Anlass |
| amount | Decimal(10,2) | Betrag in Euro |
| file_path | String (nullable) | Pfad zum hochgeladenen Beleg |
| file_name | String (nullable) | Originaler Dateiname |
| created_at | Timestamp | Erstellungszeitpunkt |
| updated_at | Timestamp | Letzter Update |

### Tabelle: `expenses` (Ausgaben)

| Feld | Typ | Beschreibung |
|------|-----|--------------|
| id | UUID/Integer | Primärschlüssel |
| date | Date | Datum der Zahlung |
| description | String | Beschreibung der Ausgabe |
| category | Enum/String | Kategorie (siehe Liste unten) |
| receipt_no | String | Beleg-Nummer (z.B. R-001) |
| amount | Decimal(10,2) | Betrag in Euro |
| file_path | String (nullable) | Pfad zum hochgeladenen Beleg |
| file_name | String (nullable) | Originaler Dateiname |
| created_at | Timestamp | Erstellungszeitpunkt |
| updated_at | Timestamp | Letzter Update |

### Tabelle: `settings` (Einstellungen)

| Feld | Typ | Beschreibung |
|------|-----|--------------|
| id | Integer | Primärschlüssel |
| year | Integer | Geschäftsjahr (z.B. 2026) |
| name | String | Name des Gewerbetreibenden |
| tax_number | String | Steuernummer |
| small_business_limit | Decimal | Kleinunternehmergrenze (default: 100000) |

### Kategorien (Enum)

```
FORTBILDUNG = "Fortbildung"
REISEKOSTEN = "Reisekosten"
UNTERKUNFT = "Unterkunft"
ARBEITSMITTEL = "Arbeitsmittel"
VERSICHERUNG = "Versicherung"
KLEIDUNG_ANTEILIG = "Kleidung (anteilig)"
SONSTIGE = "Sonstige"
```

---

## API Endpunkte

### Einnahmen

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | /api/income | Alle Einnahmen abrufen |
| GET | /api/income/:id | Einzelne Einnahme abrufen |
| POST | /api/income | Neue Einnahme erstellen |
| PUT | /api/income/:id | Einnahme aktualisieren |
| DELETE | /api/income/:id | Einnahme löschen |
| POST | /api/income/:id/upload | Beleg hochladen |
| GET | /api/income/:id/file | Beleg herunterladen |

### Ausgaben

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | /api/expenses | Alle Ausgaben abrufen |
| GET | /api/expenses/:id | Einzelne Ausgabe abrufen |
| POST | /api/expenses | Neue Ausgabe erstellen |
| PUT | /api/expenses/:id | Ausgabe aktualisieren |
| DELETE | /api/expenses/:id | Ausgabe löschen |
| POST | /api/expenses/:id/upload | Beleg hochladen |
| GET | /api/expenses/:id/file | Beleg herunterladen |

### Dashboard / Statistiken

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | /api/stats/summary | Zusammenfassung (Einnahmen, Ausgaben, Gewinn) |
| GET | /api/stats/by-category | Ausgaben gruppiert nach Kategorie |
| GET | /api/stats/by-month | Einnahmen/Ausgaben pro Monat |

### Export

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | /api/export/csv | Export als CSV |
| GET | /api/export/excel | Export als Excel (XLSX) |
| GET | /api/export/pdf | Export als PDF (optional) |

### Einstellungen

| Methode | Endpunkt | Beschreibung |
|---------|----------|--------------|
| GET | /api/settings | Einstellungen abrufen |
| PUT | /api/settings | Einstellungen aktualisieren |

---

## Frontend-Komponenten

### Seiten (Routes)

```
/                   → Dashboard
/income             → Einnahmen-Liste
/income/new         → Neue Einnahme (Formular)
/income/:id/edit    → Einnahme bearbeiten
/expenses           → Ausgaben-Liste
/expenses/new       → Neue Ausgabe (Formular)
/expenses/:id/edit  → Ausgabe bearbeiten
/settings           → Einstellungen
/export             → Export-Optionen
```

### Komponenten-Struktur

```
src/
├── components/
│   ├── layout/
│   │   ├── Header.jsx           # App-Header mit Logo und Navigation
│   │   ├── Navigation.jsx       # Tab-Navigation
│   │   ├── Sidebar.jsx          # Optional: Sidebar für Desktop
│   │   └── Layout.jsx           # Wrapper-Komponente
│   │
│   ├── dashboard/
│   │   ├── StatCard.jsx         # Einzelne Statistik-Karte
│   │   ├── StatsGrid.jsx        # Grid mit allen Statistiken
│   │   ├── CategoryPieChart.jsx # Kreisdiagramm Ausgaben
│   │   ├── MonthlyBarChart.jsx  # Balkendiagramm Monatsverlauf
│   │   └── QuickActions.jsx     # Schnell-Buttons
│   │
│   ├── income/
│   │   ├── IncomeList.jsx       # Tabelle aller Einnahmen
│   │   ├── IncomeForm.jsx       # Formular für neue/edit Einnahme
│   │   ├── IncomeRow.jsx        # Einzelne Zeile in der Tabelle
│   │   └── IncomeSummary.jsx    # Summen-Footer
│   │
│   ├── expenses/
│   │   ├── ExpenseList.jsx      # Tabelle aller Ausgaben
│   │   ├── ExpenseForm.jsx      # Formular für neue/edit Ausgabe
│   │   ├── ExpenseRow.jsx       # Einzelne Zeile in der Tabelle
│   │   ├── ExpenseSummary.jsx   # Summen-Footer
│   │   ├── CategoryBadge.jsx    # Farbige Kategorie-Anzeige
│   │   └── CategorySummary.jsx  # Zusammenfassung nach Kategorie
│   │
│   ├── shared/
│   │   ├── Modal.jsx            # Wiederverwendbares Modal
│   │   ├── FileUpload.jsx       # Drag & Drop Datei-Upload
│   │   ├── FilePreview.jsx      # Vorschau hochgeladener Dateien
│   │   ├── ConfirmDialog.jsx    # Bestätigungs-Dialog (Löschen)
│   │   ├── LoadingSpinner.jsx   # Lade-Animation
│   │   ├── EmptyState.jsx       # Anzeige wenn keine Daten
│   │   ├── ErrorMessage.jsx     # Fehler-Anzeige
│   │   ├── DatePicker.jsx       # Datum-Auswahl
│   │   ├── CurrencyInput.jsx    # Euro-Eingabefeld
│   │   └── Toast.jsx            # Benachrichtigungen
│   │
│   ├── export/
│   │   ├── ExportOptions.jsx    # Export-Auswahl (CSV, Excel, PDF)
│   │   └── ExportPreview.jsx    # Vorschau vor Export
│   │
│   └── settings/
│       ├── SettingsForm.jsx     # Einstellungs-Formular
│       └── YearSelector.jsx     # Jahr-Auswahl
│
├── hooks/
│   ├── useIncome.js             # CRUD-Operationen für Einnahmen
│   ├── useExpenses.js           # CRUD-Operationen für Ausgaben
│   ├── useStats.js              # Statistiken laden
│   ├── useFileUpload.js         # Datei-Upload Logik
│   ├── useExport.js             # Export-Funktionen
│   └── useSettings.js           # Einstellungen laden/speichern
│
├── services/
│   ├── api.js                   # Axios/Fetch Konfiguration
│   ├── incomeService.js         # API-Calls für Einnahmen
│   ├── expenseService.js        # API-Calls für Ausgaben
│   ├── statsService.js          # API-Calls für Statistiken
│   └── exportService.js         # API-Calls für Export
│
├── utils/
│   ├── formatCurrency.js        # Euro-Formatierung
│   ├── formatDate.js            # Datum-Formatierung (DE)
│   ├── generateReceiptNo.js     # Automatische Beleg-Nr.
│   ├── validateForm.js          # Formular-Validierung
│   └── constants.js             # Kategorien, Farben, etc.
│
├── context/
│   └── AppContext.jsx           # Globaler State (Jahr, Settings)
│
└── pages/
    ├── DashboardPage.jsx
    ├── IncomePage.jsx
    ├── ExpensesPage.jsx
    ├── SettingsPage.jsx
    └── ExportPage.jsx
```

---

## Detaillierte Komponenten-Spezifikationen

### 1. Header.jsx

```jsx
// Props: keine
// Enthält:
// - Logo (Schiff-Icon + "Skipper EÜR")
// - Untertitel "Einnahmen-Überschuss-Rechnung {Jahr}"
// - Export-Button (rechts)
// - Optional: User-Menu für Einstellungen
```

### 2. StatCard.jsx

```jsx
// Props:
// - icon: Lucide Icon Komponente
// - title: String (z.B. "Einnahmen")
// - value: String (formatierter Betrag)
// - subtitle: String (z.B. "5 Buchungen")
// - color: String (Tailwind Gradient Klasse)
// - trend: Number (optional, Prozent-Änderung)
```

### 3. FileUpload.jsx

```jsx
// Props:
// - onFileSelect: Function(file)
// - accept: String (z.B. "image/*,.pdf")
// - currentFile: Object (optional, bereits hochgeladene Datei)
// - onRemove: Function (Datei entfernen)
//
// Features:
// - Drag & Drop Zone
// - Click to Upload
// - Datei-Vorschau (Thumbnail für Bilder)
// - Fortschrittsanzeige beim Upload
// - Validierung (Dateigröße max. 10MB, Dateitypen)
```

### 4. ExpenseForm.jsx

```jsx
// Props:
// - initialData: Object (für Edit-Modus)
// - onSubmit: Function(data)
// - onCancel: Function
//
// Felder:
// - Datum (DatePicker, required)
// - Beschreibung (Text, required, max 200 Zeichen)
// - Kategorie (Dropdown, required)
// - Betrag (CurrencyInput, required, min 0.01)
// - Beleg-Nr. (Text, auto-generiert wenn leer)
// - Beleg-Upload (FileUpload, optional)
//
// Validierung:
// - Alle required Felder müssen ausgefüllt sein
// - Betrag muss positiv sein
// - Datum darf nicht in der Zukunft liegen
```

### 5. CategoryBadge.jsx

```jsx
// Props:
// - category: String
//
// Mapping Kategorie → Farbe:
// - Fortbildung: Blau (#3B82F6)
// - Reisekosten: Grün (#10B981)
// - Unterkunft: Orange (#F59E0B)
// - Arbeitsmittel: Violett (#8B5CF6)
// - Versicherung: Rot (#EF4444)
// - Kleidung (anteilig): Pink (#EC4899)
// - Sonstige: Grau (#6B7280)
```

### 6. Modal.jsx

```jsx
// Props:
// - isOpen: Boolean
// - onClose: Function
// - title: String
// - children: ReactNode
// - size: "sm" | "md" | "lg" (default: "md")
//
// Features:
// - Backdrop Click schließt Modal
// - ESC-Taste schließt Modal
// - Animation (Fade In/Out)
// - Scroll bei langem Inhalt
```

### 7. ConfirmDialog.jsx

```jsx
// Props:
// - isOpen: Boolean
// - onConfirm: Function
// - onCancel: Function
// - title: String
// - message: String
// - confirmText: String (default: "Löschen")
// - confirmColor: "red" | "blue" (default: "red")
```

### 8. Toast.jsx

```jsx
// Props (via Context/Hook):
// - message: String
// - type: "success" | "error" | "warning" | "info"
// - duration: Number (ms, default: 3000)
//
// Features:
// - Auto-Hide nach duration
// - Manuell schließbar
// - Stapelbar (mehrere Toasts)
// - Position: Top-Right
```

---

## Features im Detail

### Dashboard

1. **Statistik-Karten (4 Stück):**
   - Einnahmen (Summe, Anzahl Buchungen)
   - Ausgaben (Summe, Anzahl Buchungen)
   - Gewinn/Verlust (Berechnung, farblich markiert)
   - Kleinunternehmer-Status (Prozent der Grenze)

2. **Kreisdiagramm:**
   - Ausgaben nach Kategorie
   - Legende mit Farben
   - Hover: Betrag anzeigen
   - Klick auf Segment: Filter auf Kategorie

3. **Balkendiagramm:**
   - X-Achse: Monate (Jan-Dez)
   - Y-Achse: Betrag in Euro
   - Zwei Balken pro Monat: Einnahmen (grün), Ausgaben (rot)
   - Tooltip mit genauen Werten

4. **Quick Actions:**
   - Button "Einnahme hinzufügen" → Öffnet Modal
   - Button "Ausgabe hinzufügen" → Öffnet Modal

### Einnahmen-Verwaltung

1. **Liste:**
   - Sortierbar nach Datum, Betrag
   - Filterbar nach Zeitraum
   - Suchbar nach Beschreibung
   - Pagination (optional bei vielen Einträgen)

2. **Tabellen-Spalten:**
   - Datum (formatiert: TT.MM.JJJJ)
   - Auftraggeber
   - Törn/Anlass
   - Betrag (rechtsbündig, grün)
   - Beleg-Icon (klickbar wenn vorhanden)
   - Aktionen (Edit, Delete)

3. **Footer:**
   - Summe aller angezeigten Einnahmen

### Ausgaben-Verwaltung

1. **Liste:**
   - Sortierbar nach Datum, Betrag, Kategorie
   - Filterbar nach Kategorie, Zeitraum
   - Suchbar nach Beschreibung

2. **Tabellen-Spalten:**
   - Datum
   - Beschreibung
   - Kategorie (farbiger Badge)
   - Beleg-Nr.
   - Betrag (rechtsbündig, rot)
   - Beleg-Icon
   - Aktionen

3. **Kategorie-Zusammenfassung:**
   - Cards/Liste mit Summe pro Kategorie
   - Fortschrittsbalken relativ zur Gesamtsumme

### Datei-Upload

1. **Unterstützte Formate:**
   - Bilder: JPG, PNG, HEIC
   - Dokumente: PDF
   - Max. Größe: 10 MB

2. **Speicherung:**
   - Dateien werden mit UUID umbenannt
   - Originaler Dateiname wird in DB gespeichert
   - Ordnerstruktur: `/uploads/{year}/{type}/{id}_{filename}`

3. **Vorschau:**
   - Bilder: Thumbnail
   - PDF: Icon mit Dateiname
   - Download-Button

### Export

1. **CSV-Export:**
   - Semikolon als Trennzeichen (Excel-kompatibel)
   - UTF-8 mit BOM
   - Separate Abschnitte für Einnahmen, Ausgaben, Zusammenfassung

2. **Excel-Export:**
   - XLSX-Format
   - Mehrere Tabellenblätter (wie die ursprüngliche Excel-Datei)
   - Formatierung: Währung, Datum
   - Formeln für Summen

3. **Optional – PDF-Export:**
   - Druckbare Übersicht
   - Für Steuerberater/Finanzamt

### Einstellungen

1. **Persönliche Daten:**
   - Name
   - Steuernummer
   - Geschäftsjahr (Auswahl)

2. **App-Einstellungen:**
   - Kleinunternehmer-Grenze (default: 100.000 €)
   - Währungsformat
   - Sprache (optional)

---

## Datenpersistenz

### Option A: LocalStorage (Einfach, kein Backend)

```javascript
// Für MVP/Prototyp
// Daten werden im Browser gespeichert
// Nachteil: Keine Synchronisation zwischen Geräten

const STORAGE_KEYS = {
  INCOME: 'skipper_eur_income',
  EXPENSES: 'skipper_eur_expenses',
  SETTINGS: 'skipper_eur_settings'
};
```

### Option B: SQLite + Express (Lokal, mit Backend)

```javascript
// Für lokale Installation
// Daten bleiben auf dem Rechner
// Vorteil: Echte Datenbank, Backup möglich
```

### Option C: Cloud (PostgreSQL + Vercel/Railway)

```javascript
// Für Online-Version
// Daten in der Cloud
// Vorteil: Von überall erreichbar
// Nachteil: Datenschutz-Überlegungen (Finanzdaten!)
```

**Empfehlung für Start:** Option A (LocalStorage) oder Option B (SQLite lokal)

---

## UI/UX Guidelines

### Farben

```javascript
const colors = {
  primary: '#3B82F6',      // Blau
  success: '#10B981',      // Grün (Einnahmen)
  danger: '#EF4444',       // Rot (Ausgaben)
  warning: '#F59E0B',      // Orange
  neutral: '#6B7280',      // Grau
  
  // Hintergründe
  bgPrimary: '#FFFFFF',
  bgSecondary: '#F9FAFB',
  bgAccent: '#EFF6FF',
};
```

### Typografie

```javascript
const typography = {
  fontFamily: 'Inter, system-ui, sans-serif',
  
  heading1: 'text-2xl font-bold',
  heading2: 'text-xl font-semibold',
  heading3: 'text-lg font-semibold',
  body: 'text-sm',
  small: 'text-xs',
};
```

### Abstände

```javascript
const spacing = {
  page: 'px-4 sm:px-6 py-6',
  card: 'p-5',
  section: 'space-y-6',
  grid: 'gap-4',
};
```

### Responsive Breakpoints

```javascript
// Tailwind Defaults
// sm: 640px
// md: 768px
// lg: 1024px
// xl: 1280px

// Mobile First Approach
// - Dashboard: 1 Spalte → 2 Spalten → 4 Spalten
// - Tabellen: Horizontal scrollbar auf Mobile
// - Modals: Fullscreen auf Mobile
```

---

## Sicherheit

1. **Eingabevalidierung:**
   - Alle Eingaben serverseitig validieren
   - SQL-Injection verhindern (Prepared Statements)
   - XSS verhindern (Output Encoding)

2. **Datei-Upload:**
   - Dateityp-Validierung (Magic Bytes, nicht nur Extension)
   - Größenlimit enforced
   - Dateien außerhalb des Web-Roots speichern

3. **Keine Authentifizierung (für lokale Version):**
   - App ist nur für lokale Nutzung gedacht
   - Bei Cloud-Version: Auth hinzufügen (z.B. NextAuth)

---

## Entwicklungs-Reihenfolge (Empfehlung)

### Phase 1: Grundgerüst
1. Projekt Setup (Vite + React + Tailwind)
2. Routing einrichten
3. Layout-Komponenten (Header, Navigation)
4. LocalStorage Service

### Phase 2: Kernfunktionen
5. Einnahmen CRUD (Liste, Formular, Löschen)
6. Ausgaben CRUD (Liste, Formular, Löschen)
7. Kategorie-System

### Phase 3: Dashboard
8. Statistik-Berechnung
9. StatCards
10. Charts (Recharts)

### Phase 4: Erweiterungen
11. Datei-Upload
12. Export (CSV, Excel)
13. Einstellungen

### Phase 5: Polish
14. Responsive Design
15. Animationen
16. Error Handling
17. Loading States

---

## Beispiel-Befehle für Claude Code

```bash
# Projekt initialisieren
npm create vite@latest skipper-eur -- --template react
cd skipper-eur
npm install

# Dependencies installieren
npm install tailwindcss postcss autoprefixer
npm install react-router-dom
npm install recharts
npm install lucide-react
npm install xlsx  # Für Excel-Export

# Tailwind konfigurieren
npx tailwindcss init -p

# Entwicklungsserver starten
npm run dev
```

---

## Testdaten

```javascript
const sampleIncome = [
  { id: 1, date: '2026-04-20', description: 'Charter-Unternehmen XY', occasion: 'Törn Kroatien', amount: 800 },
  { id: 2, date: '2026-06-15', description: 'Segelschule ABC', occasion: 'Ausbildungstörn Ostsee', amount: 600 },
  { id: 3, date: '2026-08-10', description: 'Privat-Charter Müller', occasion: 'Familien-Törn Mallorca', amount: 1100 },
];

const sampleExpenses = [
  { id: 1, date: '2026-01-10', description: 'SSS Prüfungsgebühr', category: 'Fortbildung', receiptNo: 'R-001', amount: 180 },
  { id: 2, date: '2026-01-15', description: 'Flug Berlin - Split', category: 'Reisekosten', receiptNo: 'R-002', amount: 250 },
  { id: 3, date: '2026-01-15', description: 'Flug Split - Berlin', category: 'Reisekosten', receiptNo: 'R-003', amount: 250 },
  { id: 4, date: '2026-04-14', description: 'Hotel Split (1 Nacht)', category: 'Unterkunft', receiptNo: 'R-004', amount: 85 },
  { id: 5, date: '2026-03-01', description: 'Seekarten Kroatien', category: 'Arbeitsmittel', receiptNo: 'R-005', amount: 75 },
  { id: 6, date: '2026-02-15', description: 'Skipperhaftpflicht 2026', category: 'Versicherung', receiptNo: 'R-006', amount: 150 },
  { id: 7, date: '2026-03-20', description: 'Segeljacke (50% gewerbl.)', category: 'Kleidung (anteilig)', receiptNo: 'R-007', amount: 200 },
];
```

---

## Abnahmekriterien

- [ ] Dashboard zeigt korrekte Summen an
- [ ] Einnahmen können erstellt, bearbeitet, gelöscht werden
- [ ] Ausgaben können erstellt, bearbeitet, gelöscht werden
- [ ] Kategorien werden farblich unterschieden
- [ ] Charts zeigen korrekte Daten
- [ ] Datei-Upload funktioniert (Bilder, PDF)
- [ ] CSV-Export enthält alle Daten
- [ ] Excel-Export öffnet korrekt in Excel
- [ ] App ist responsive (Mobile, Tablet, Desktop)
- [ ] Daten bleiben nach Browser-Refresh erhalten
- [ ] Beleg-Nummern werden automatisch generiert
- [ ] Kleinunternehmer-Grenze wird angezeigt

---

*Erstellt: Dezember 2025*
