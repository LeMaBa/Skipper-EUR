# Skipper-EUR Roadmap

## Übersicht

Diese Roadmap beschreibt geplante Features für Skipper-EUR, gruppiert nach Priorität und Themenbereich.

```
Status-Legende:
[ ] Geplant
[~] In Arbeit
[x] Fertig
```

---

## Phase 1: Kommunikation & Versand

### E-Mail-Versand ✓
> Rechnungen direkt aus der App per E-Mail versenden

- [x] SMTP-Konfiguration in Settings
- [x] E-Mail-Templates (Betreff, Text)
- [x] PDF als Anhang
- [x] Versand-Historie pro Rechnung
- [x] CC/BCC Support

### Mahnwesen ✓
> Manuelles Mahnwesen mit 3 Stufen und konfigurierbaren Gebühren

- [x] Mahnstufen definieren (Zahlungserinnerung, Mahnung, Letzte Mahnung)
- [x] Mahngebühren konfigurierbar pro Stufe (Settings-Tab)
- [x] Manueller Versand per Button (Skipper entscheidet)
- [x] Mahnungs-Template mit eskalierendem Ton (Handlebars)
- [x] Dashboard-Widget für offene Mahnungen
- [x] Mahnhistorie pro Rechnung
- [x] Forderungsaufstellung (Rechnung + Gebühren)
- [x] GoBD-konform (Gebühren separat, locked invoices unverändert)
- [x] Duplikat-Schutz (UNIQUE constraint pro Rechnung/Stufe)

### E-Rechnung (ZUGFeRD / XRechnung) ✓
> Gesetzeskonforme elektronische Rechnungen nach EU-Norm EN 16931

**Hintergrund:** Ab 01.01.2025 Empfangspflicht fuer alle B2B-Unternehmen, ab 2028 Sendepflicht fuer alle (Wachstumschancengesetz). Betrifft auch Kleinunternehmer nach §19 UStG.

**Gewaehlter Ansatz:** ZUGFeRD 2.2 / Factur-X (BASIC-Profil) - Hybrid-PDF mit eingebettetem XML, abwaertskompatibel.

- [x] **XML-Generierung** nach EN 16931 BASIC (Handlebars-Template, alle BT-Codes)
- [x] **ZUGFeRD-Profil** BASIC (Mindestanforderung fuer GoBD-Konformitaet)
- [x] **PDF/A-3b Erzeugung** - pdf-lib fuer Konvertierung + XML-Einbettung (factur-x.xml)
- [x] **Pflichtfelder erweitern** - buyer_reference (BT-13), leitweg_id (BT-10), e_invoice_format, customer.ust_id
- [x] **XRechnung-Export** - Reines XML fuer B2G-Kunden (Behoerden), eigene Route /xrechnung
- [x] **Validierung** - Pflichtfeld-Pruefung (Verkaeufer/Kaeufer-Daten, Positionen, Betraege)
- [x] **Empfang & Import** - Eingehende ZUGFeRD/XRechnung-PDFs einlesen und als Ausgabe erfassen
- [x] **Settings** - E-Rechnungs-Tab mit globalem Toggle, Profil-Auswahl, Pflichtfeld-Check
- [x] **Kennzeichnung** - ZUGFeRD/XRechnung-Badges in Rechnungsliste + Download-Dropdown

### IMAP-Posteingang ✓
> Rechnungen per E-Mail empfangen, automatisch parsen und als Ausgabe uebernehmen

- [x] **IMAP-Konfiguration** in Einstellungen (Host, Port, SSL, Benutzer, Passwort, Ordner)
- [x] **Verbindungstest** - IMAP-Verbindung vor dem Speichern pruefen
- [x] **Manueller Abruf** - "Jetzt pruefen" Button im Posteingang
- [x] **Automatisches Polling** - Konfigurierbares Intervall (60-3600 Sek.)
- [x] **Anhang-Erkennung** - PDF/XML-Anhaenge automatisch an E-Rechnung-Parser senden
- [x] **Review-Queue** - Posteingang-Seite mit Status-Filter (Neu/Importiert/Verworfen)
- [x] **Rechnungsvorschau** - Erkannte Daten (Absender, Betrag, Rechnungs-Nr.) in der Nachricht
- [x] **Import als Ausgabe** - Erkannte Daten direkt ins Ausgabenformular uebernehmen
- [x] **Deduplizierung** - Gleiche E-Mails werden nicht doppelt gespeichert (UNIQUE auf user_id + message_uid)
- [x] **Sichere Passwortspeicherung** - IMAP-Passwort AES-256-GCM verschluesselt
- [x] **Docker-Integration** - email-service erreicht pdf-service fuer Anhang-Parsing

---

## Phase 2: Mobile & PWA

### Progressive Web App ✓
> Skipper-EUR als installierbare App auf allen Geräten

- [x] Web App Manifest
- [x] Service Worker für Caching (Workbox Precaching + Runtime-Caching)
- [x] Offline-Erkennung mit Hinweis-Banner
- [ ] Push-Notifications
- [x] Add-to-Homescreen / Installierbarkeit
- [x] Auto-Update mit Benutzer-Prompt

### Mobile Optimierungen ✓
> Bessere Nutzung auf Smartphones und Tablets

- [x] Responsive Anpassungen (Bottom-Tab-Bar, Mobile Card-Layouts, Fullscreen-Modals)
- [x] Touch-optimierte Eingaben (größere Tap-Targets, kompaktere Upload-Bereiche)
- [x] Swipe-Gesten (Links/Rechts-Wischen auf Cards für Löschen/Bearbeiten)
- [x] Kamera-Integration für Beleg-Scan (native Kamera via capture-Attribut)
- [x] Offline-Queue für Uploads (localStorage-basiert, Auto-Sync bei Reconnect)

### Sidebar-Navigation ✓
> Einklappbare Sidebar auf Desktop, optimierte Bottom Bar auf Mobile

- [x] Desktop: Einklappbare Sidebar (240px ↔ 64px) mit localStorage-Persistenz
- [x] Gruppierte Navigation (Hauptbereich, Verwaltung, Extras) mit Section-Labels
- [x] Active State mit blauem Rand + Farbe, Hover-Effekte
- [x] Sidebar-Footer: Einstellungen, Dark Mode Toggle, User-Info, Logout
- [x] Collapsed-Modus: Nur Icons mit Tooltips
- [x] Mobile: Schlanker Header (Logo + Avatar → Settings)
- [x] Mobile: Bottom Bar mit 4 Icons + Mehr-Menü (inkl. Einstellungen)
- [x] Smooth Transition (200ms) bei Sidebar-Toggle
- [x] Header und UserMenu-Dropdown durch Sidebar ersetzt

---

## Phase 3: Automatisierung

### Wiederkehrende Rechnungen
> Automatische Generierung von Abo- und Monatsrechnungen

- [ ] Intervall-Konfiguration (wöchentlich, monatlich, jährlich)
- [ ] Start-/Enddatum
- [ ] Automatische Rechnungsnummer
- [ ] E-Mail-Versand bei Erstellung
- [ ] Dashboard für aktive Abos

### Regelbasierte Kategorisierung
> Ausgaben automatisch kategorisieren

- [ ] Regeln basierend auf Beschreibung/Betrag
- [ ] Lernfähige Vorschläge
- [ ] Bulk-Kategorisierung
- [ ] Import-Regeln für Bankdaten

### Bankanbindung
> Automatischer Zahlungsabgleich

- [ ] FinTS/HBCI Integration
- [ ] Kontoauszüge importieren
- [ ] Automatisches Matching Zahlung ↔ Rechnung
- [ ] Offene Posten abgleichen
- [ ] Multi-Bank Support

---

## Phase 4: Reporting & Steuern

### Dashboard & Analytics ✓
> Finanzübersicht auf einen Blick

- [x] Umsatz-/Gewinn-Charts (kumulierter AreaChart)
- [x] Cashflow-Prognose (3 Monate, offene Rechnungen + Ausgaben-Durchschnitt)
- [x] Top-Kunden Übersicht (Top 5 mit Fortschrittsbalken)
- [x] Ausgaben nach Kategorie (PieChart)
- [x] Vergleich Vorjahr/Vormonat (Trend-Pfeile in StatCards + Vorjahr-Toggle im BarChart)

### Steuer-Exports
> Daten für Steuerberater und Finanzamt

- [ ] USt-Voranmeldung (ELSTER-Format)
- [ ] EÜR-Export (Einnahmen-Überschuss-Rechnung)
- [ ] BWA (Betriebswirtschaftliche Auswertung)
- [ ] DATEV-Export
- [ ] Jahresabschluss-Bericht

---

## Phase 5: Erweiterungen

### Angebote & Kostenvoranschläge ✓
> Angebote erstellen, an Kunden senden, und bei Annahme mit einem Klick in eine Rechnung umwandeln

- [x] Angebots-Erstellung (Kunde, Positionen, Steuersatz, Template)
- [x] Gültigkeitsdatum (Standard: 30 Tage)
- [x] Status-Workflow: Entwurf → Versendet → Angenommen/Abgelehnt/Abgelaufen → Umgewandelt
- [x] **In Rechnung umwandeln** - Positionen und Daten werden in neue Rechnung kopiert
- [x] PDF-Generierung mit Angebots-Labels ("ANGEBOT", "Angebots-Nr.", "Gültig bis")
- [x] Angebots-Templates (gleiche Templates wie Rechnungen)
- [x] E-Mail-Versand (Angebots-PDF als Anhang)
- [x] Mobile Cards + Desktop Table
- [x] Navigation: "Angebote" in Sidebar (Verwaltung) und Mobile Mehr-Menü

### Kundenportal
> Kunden können ihre Rechnungen online einsehen

- [ ] Kunden-Login (Magic Link)
- [ ] Rechnungsübersicht
- [ ] PDF-Download
- [ ] Online-Zahlung (PayPal/Stripe)
- [ ] Zahlungsbestätigung

### Produkt-/Leistungskatalog
> Vordefinierte Positionen für schnelle Rechnungserstellung

- [ ] Produkte/Dienstleistungen anlegen
- [ ] Preise und Beschreibungen
- [ ] Schnellauswahl bei Rechnungserstellung
- [ ] Kategorien
- [ ] Preishistorie

---

## Phase 6: Integrationen

### API & Webhooks
> Anbindung an externe Systeme

- [ ] REST API für alle Entitäten
- [ ] API-Keys Verwaltung
- [ ] Webhooks für Events
- [ ] Dokumentation (OpenAPI/Swagger)

### Import/Export
> Datenaustausch mit anderen Systemen

- [ ] CSV-Import (Kunden, Rechnungen)
- [ ] Excel-Export
- [ ] Backup/Restore
- [ ] Migration von anderen Tools

---

## Phase 7: Skipper & Bordbuero

### Digitales Toernbuch
> Fahrten dokumentieren und mit Einnahmen/Ausgaben verknuepfen

- [ ] Toern-Eintraege (Datum, Route, Abfahrt/Ankunft, Seemeilen)
- [ ] Passagier-/Crew-Anzahl pro Toern
- [ ] Automatische Verknuepfung Toern ↔ Rechnung ↔ Einnahme
- [ ] Kraftstoffverbrauch pro Toern (Liter, Kosten, Verbrauch/nm)
- [ ] Saisonstatistik (Gesamtmeilen, Toernanzahl, Durchschnittserloese)
- [ ] Export als Fahrtenbuch-PDF (fuer Behoerden/Versicherungen)

### Boots-Betriebskosten
> Laufende Kosten pro Schiff tracken und auswerten

- [ ] Schiff-Stammdaten (Name, Typ, Heimathafen, Baujahr)
- [ ] Wartungsintervalle mit Erinnerungen (Motor, Sicherheitsausruestung, TUeV)
- [ ] Treibstoff-Log (Tankfuellungen, Preise, Verbrauchshistorie)
- [ ] Kosten pro Seemeile / pro Saison berechnen
- [ ] Multi-Boot Support (fuer Skipper mit mehreren Schiffen)

### Lizenzen & Zertifikate
> Ablaufdaten im Blick behalten

- [ ] Scheine verwalten (SKS, SSS, SHS, SBF, Funkzeugnis, Pyroschein)
- [ ] Ablaufdatum-Tracking mit Vorwarnungen
- [ ] Dokumente als Scan hinterlegen
- [ ] Crew-Lizenzen verwalten (fuer Mitarbeiter-Skipper)

### Saisonplanung
> Charter-Saison planen und Auslastung optimieren

- [ ] Kalenderansicht fuer gebuchte Toerns
- [ ] Verfuegbarkeitsanzeige
- [ ] Saison-Umsatzziel mit Fortschrittsbalken
- [ ] Vergleich aktuelle Saison vs. Vorjahr

---

## Phase 8: Dokumentenmanagement & KI

### Digitale Ablage (DMS)
> Alle Belege und Dokumente zentral verwalten

- [ ] Ordnerstruktur (automatisch nach Jahr/Monat/Typ)
- [ ] Volltext-Suche ueber alle Dokumente (OCR-Index)
- [ ] Tags und Labels fuer Dokumente
- [ ] Verknuepfung Dokument ↔ Buchung (Einnahme/Ausgabe/Rechnung)
- [ ] Aufbewahrungsfristen-Tracker (10 Jahre GoBD) mit Loeschhinweis
- [ ] Bulk-Upload (mehrere Belege auf einmal)

### KI-Assistent
> Intelligente Automatisierung mit lokalem LLM

- [ ] Smarte Kategorie-Vorschlaege (lernt aus bisherigen Buchungen)
- [ ] Anomalie-Erkennung (ungewoehnlich hohe Ausgaben, doppelte Buchungen)
- [ ] Automatische Beschreibung aus Beleg-Scan
- [ ] Natuerlichsprachliche Suche ("Alle Hafengebuehren letzten Sommer")
- [ ] Steuer-Spar-Hinweise (z.B. absetzbare Kosten erkennen)

### Zeiterfassung
> Arbeitsstunden pro Toern/Kunde erfassen

- [ ] Timer-Funktion (Start/Stop)
- [ ] Manuelle Stunden-Eintraege
- [ ] Stundensatz pro Kunde/Leistungsart
- [ ] Automatische Rechnungserstellung aus Zeiteintraegen
- [ ] Monatsreport (Stunden pro Kunde/Projekt)

---

## Phase 9: Multi-User & Zusammenarbeit

### Steuerberater-Zugang
> Steuerberater kann Daten einsehen ohne Vollzugriff

- [ ] Einladung per E-Mail (Read-Only Rolle)
- [ ] Eingeschraenkte Ansicht (nur Finanzdaten, keine Einstellungen)
- [ ] Export-Zugriff (DATEV, CSV)
- [ ] Zeitlich begrenzter Zugang (z.B. fuer Jahresabschluss)

### Multi-Waehrung
> Internationale Toerns mit verschiedenen Waehrungen abrechnen

- [ ] Ausgaben in Fremdwaehrung erfassen (USD, GBP, HRK, SEK, NOK, DKK)
- [ ] Automatischer Wechselkurs (EZB-Tageskurs)
- [ ] Umrechnung in EUR fuer EUeR
- [ ] Waehrungs-Gewinne/-Verluste ausweisen
- [ ] Historische Kurse fuer Jahresabschluss

### Chartervertragsverwaltung
> Vertraege mit Kunden digital verwalten

- [ ] Vertrags-Templates (Tagestoern, Wochencharter, Skippertraining)
- [ ] Anzahlungen & Restzahlungen tracken
- [ ] AGB und Stornobedingungen hinterlegen
- [ ] Digitale Signatur (via E-Mail-Bestaetigung)
- [ ] Automatische Rechnung bei Vertragsabschluss

### Benachrichtigungen & Erinnerungen
> Nichts mehr vergessen

- [ ] Faellige Rechnungen (Zahlungseingaenge pruefen)
- [ ] Ablaufende Lizenzen/Zertifikate
- [ ] Steuertermine (USt-Voranmeldung, EUeR-Abgabe)
- [ ] Wartungstermine (Boot, Ausruestung)
- [ ] Konfigurierbar: E-Mail, Push-Notification oder beides

---

## Abgeschlossene Features

### PDF-System ✓
- [x] Backend PDF-Service (Puppeteer)
- [x] Editierbare Templates
- [x] Template-Editor mit Live-Preview
- [x] Logo-Upload
- [x] Server-seitige Archivierung
- [x] Job-Dashboard

### OCR-System ✓
- [x] Beleg-Scan mit PaddleOCR
- [x] KI-Extraktion mit Ollama
- [x] Automatische Kategorisierung

### E-Mail-Versand ✓
- [x] SMTP-Konfiguration in Settings
- [x] E-Mail-Templates mit Handlebars
- [x] PDF als Anhang
- [x] Versand-Historie pro Rechnung
- [x] CC/BCC Support
- [x] Sichere Passwortspeicherung (AES-256-GCM)

### Mahnwesen ✓
- [x] 3 Mahnstufen (Zahlungserinnerung, Mahnung, Letzte Mahnung)
- [x] Konfigurierbare Mahngebühren & Zahlungsfristen
- [x] Manueller Versand per Button bei überfälligen Rechnungen
- [x] E-Mail-Template mit eskalierendem Ton
- [x] Mahnhistorie pro Rechnung mit E-Mail-Status
- [x] Dashboard-Widget "Offene Mahnungen"
- [x] GoBD-konforme Gebührentrennung
- [x] Duplikat-Schutz (jede Stufe nur einmal pro Rechnung)

### E-Rechnung (ZUGFeRD / XRechnung) ✓
- [x] ZUGFeRD 2.2 / Factur-X BASIC-Profil (EN 16931)
- [x] PDF/A-3b Konvertierung mit pdf-lib (XMP Metadata, OutputIntent, EmbeddedFiles)
- [x] Handlebars XML-Template (CrossIndustryInvoice)
- [x] XRechnung-Export (reines XML fuer B2G)
- [x] Neue DB-Felder: buyer_reference, leitweg_id, e_invoice_format, customer.ust_id
- [x] Opt-in pro Rechnung + globaler Default in Settings
- [x] Pflichtfeld-Validierung (Verkaeufer/Kaeufer/Positionen)
- [x] Steuer-Kategorie-Mapping (S = Standard, E = Kleinunternehmer)
- [x] ZUGFeRD/XRechnung-Badges in Rechnungsliste
- [x] Download-Dropdown mit format-spezifischen Optionen
- [x] Settings-Tab "E-Rechnung" mit Pflichtfeld-Checkliste
- [x] Empfang & Import (ZUGFeRD-PDF + XRechnung-XML als Ausgabe erfassen)

### IMAP-Posteingang ✓
- [x] IMAP-Konfiguration in Einstellungen (E-Mail-Tab)
- [x] Verbindungstest und sichere Passwortspeicherung (AES-256-GCM)
- [x] Manueller Abruf ("Jetzt prüfen")
- [x] Automatisches Polling mit konfigurierbarem Intervall
- [x] PDF/XML-Anhänge automatisch an E-Rechnung-Parser senden
- [x] Review-Queue mit Status-Filter (Neu / Importiert / Verworfen)
- [x] Rechnungsvorschau (Absender, Betrag, Rechnungs-Nr.)
- [x] Import als Ausgabe (Daten direkt ins Formular)
- [x] Deduplizierung (UNIQUE auf user_id + message_uid)
- [x] Docker-Integration (email-service → pdf-service Kommunikation)

### PWA ✓
- [x] Web App Manifest & Icons
- [x] Service Worker (Workbox Precaching)
- [x] Runtime-Caching für Supabase API
- [x] Offline-Banner bei fehlender Verbindung
- [x] Auto-Update Prompt
- [x] iOS & Android Installierbarkeit

### Mobile Optimierungen ✓
- [x] Bottom-Tab-Bar Navigation (5 Icons + "Mehr"-Menü) auf Mobile, horizontale Tabs auf Desktop
- [x] Mobile Card-Layouts für Ausgaben, Einnahmen und Rechnungen (statt Tabellen)
- [x] Fullscreen-Modals auf Mobile (zentriert auf Desktop)
- [x] Touch-optimierte FileUpload-Komponente (kompakter, größere Targets)
- [x] Kamera-Integration für Beleg-Scan (nativer Kamera-Zugriff via capture="environment")
- [x] Swipe-Gesten auf Mobile-Cards (Links → Löschen, Rechts → Bearbeiten)
- [x] Offline-Queue für Uploads (max 5, localStorage, Auto-Sync bei Reconnect)
- [x] Icon-only Buttons auf Mobile für Header-Aktionen

### Sidebar-Navigation ✓
- [x] Desktop: Einklappbare Sidebar (240px ↔ 64px) mit Collapse-Toggle
- [x] Gruppierte Nav-Items mit Section-Labels (Verwaltung, Extras)
- [x] Sidebar-Footer mit Einstellungen, Dark Mode, User-Info und Logout
- [x] Collapsed: Nur Icons mit Tooltips, localStorage-Persistenz
- [x] Mobile: Schlanker Header (Logo + Avatar) + Bottom Bar (4 + Mehr-Menü)
- [x] Smooth CSS-Transition (200ms) bei Toggle
- [x] Header + UserMenu-Dropdown entfernt, in Sidebar integriert

### Observability & Monitoring ✓
- [x] Shared Observability Package (@skipper/observability) mit Pino, prom-client, uuid
- [x] Strukturiertes JSON-Logging mit Request-IDs und Log-Level-Konfiguration
- [x] Prometheus-Metriken fuer alle Services (HTTP + Business-Metriken)
- [x] React Error Boundary mit automatischem Remote-Reporting
- [x] Web Vitals Monitoring (LCP, FID, CLS)
- [x] Prometheus + Grafana in Docker-Compose (Ports 9090/3100)
- [x] Vorkonfiguriertes Grafana-Dashboard (Service Health, Request Rate, Latenz, Business Metrics)
- [x] Erweiterte Health-Checks mit Dependency-Status (/health Endpoint)
- [x] Frontend Log-Endpoint mit Rate-Limiting (/api/logs)

### Angebote & Kostenvoranschläge ✓
- [x] Angebots-CRUD (Erstellen, Bearbeiten, Löschen - nur im Status Entwurf)
- [x] Status-Workflow: Entwurf → Versendet → Angenommen/Abgelehnt/Abgelaufen → Umgewandelt
- [x] In Rechnung umwandeln (Positionen kopieren, Angebot als "Umgewandelt" markieren)
- [x] PDF mit Angebots-Labels (Backend + pdfMake Fallback)
- [x] Dynamische HTML-Template-Labels (documentType Parameter)
- [x] E-Mail-Versand (Angebots-PDF als Anhang)
- [x] Mobile Cards + Desktop Table
- [x] Navigation: Sidebar (Verwaltung) + Mobile Mehr-Menü
- [x] DB: quotes + quote_items Tabellen, RLS, Auto-Nummer (AN-YYYY-NNNN)

### Dashboard & Analytics ✓
- [x] Vorjahr-Trends in StatCards (Einnahmen, Ausgaben, Gewinn mit %-Pfeilen)
- [x] Kumulierter Umsatz & Gewinn (AreaChart mit 3 Flächen)
- [x] Vorjahr-Toggle im monatlichen Verlauf (halbtransparente Balken)
- [x] Cashflow-Prognose (Ist-Linie + gestrichelte 3-Monats-Prognose)
- [x] Top 5 Kunden (Tabelle mit Umsatz, Rechnungsanzahl, Fortschrittsbalken)
- [x] Dark Mode und Responsive für alle neuen Widgets

---

## Priorisierung

| Feature | Aufwand | Nutzen | Priorität |
|---------|---------|--------|-----------|
| ~~E-Mail-Versand~~ | ~~Mittel~~ | ~~Hoch~~ | ✅ Fertig |
| ~~PWA~~ | ~~Mittel~~ | ~~Hoch~~ | ✅ Fertig |
| ~~Mahnwesen~~ | ~~Mittel~~ | ~~Mittel~~ | ✅ Fertig |
| ~~E-Rechnung (ZUGFeRD)~~ | ~~Hoch~~ | ~~Hoch~~ | ✅ Fertig |
| ~~Mobile Optimierungen~~ | ~~Mittel~~ | ~~Hoch~~ | ✅ Fertig |
| ~~Observability & Monitoring~~ | ~~Mittel~~ | ~~Hoch~~ | ✅ Fertig |
| Wiederkehrende Rechnungen | Mittel | Hoch | 🔴 Hoch |
| ~~Angebote & Kostenvoranschlaege~~ | ~~Mittel~~ | ~~Hoch~~ | ✅ Fertig |
| Digitales Toernbuch | Mittel | Hoch | 🔴 Hoch |
| ~~Dashboard & Analytics~~ | ~~Niedrig~~ | ~~Mittel~~ | ✅ Fertig |
| Boots-Betriebskosten | Niedrig | Hoch | 🟡 Mittel |
| Lizenzen & Zertifikate | Niedrig | Mittel | 🟡 Mittel |
| Steuer-Exports (DATEV) | Mittel | Hoch | 🟡 Mittel |
| Zeiterfassung | Mittel | Mittel | 🟡 Mittel |
| Saisonplanung | Mittel | Mittel | 🟡 Mittel |
| KI-Assistent | Hoch | Mittel | 🟢 Spaeter |
| Digitale Ablage (DMS) | Mittel | Mittel | 🟢 Spaeter |
| Multi-Waehrung | Mittel | Mittel | 🟢 Spaeter |
| Bankanbindung | Hoch | Hoch | 🟢 Spaeter |
| Steuerberater-Zugang | Niedrig | Mittel | 🟢 Spaeter |
| Chartervertragsverwaltung | Hoch | Mittel | 🟢 Spaeter |
| Kundenportal | Hoch | Mittel | 🟢 Spaeter |
| Benachrichtigungen | Mittel | Mittel | 🟢 Spaeter |

---

## Phase 10: Observability & Monitoring ✓
> Strukturiertes Logging, Metriken und Dashboards für alle Services

- [x] Shared Observability Package (@skipper/observability)
- [x] Strukturiertes Logging mit Pino (JSON, Log-Level, Request-IDs)
- [x] Prometheus-Metriken (HTTP + Business-Metriken)
- [x] React Error Boundary mit Remote-Reporting
- [x] Web Vitals Monitoring (LCP, FID, CLS)
- [x] Prometheus + Grafana in Docker-Compose
- [x] Vorkonfigurierte Grafana-Dashboards
- [x] Erweiterte Health-Checks (Dependency-Status)

---

## Nächste Schritte

1. **Wiederkehrende Rechnungen** - Automatische Generierung von Abo-/Monatsrechnungen
2. **Digitales Toernbuch** - Fahrten dokumentieren, Seemeilen tracken, mit Buchungen verknuepfen
3. **Boots-Betriebskosten** - Wartungsintervalle, Treibstoff-Log, Kosten/Seemeile
4. **Steuer-Exports (DATEV)** - USt-Voranmeldung, EUeR-Export, BWA

---

*Zuletzt aktualisiert: Februar 2026*
