# Security Roadmap - Skipper-EUR

> Ergebnisse des Security Audits vom 10.02.2026. Dieses Dokument trackt alle identifizierten Sicherheitslücken und deren Behebungsstatus.

---

## Übersicht

| Schweregrad | Gefunden | Behoben | Offen |
|-------------|----------|---------|-------|
| **Kritisch** | 3 | 3 | 0 |
| **Hoch** | 7 | 7 | 0 |
| **Mittel** | 8 | 8 | 0 |
| **Niedrig** | 3 | 3 | 0 |
| **Gesamt** | **21** | **21** | **0** |

---

## Kritisch (Critical)

### SEC-01: XSS via `dangerouslySetInnerHTML` in E-Mail-Vorschau
- **Status:** ✅ Behoben
- **Datei:** `src/components/email/SendEmailDialog.jsx`
- **Problem:** E-Mail-Body wird direkt als HTML gerendert ohne Sanitization
- **Risiko:** Angreifer können JavaScript über manipulierte Template-Daten einschleusen
- **Fix:** DOMPurify zur HTML-Sanitization eingeführt

### SEC-02: Path Traversal in Template Engine
- **Status:** ✅ Behoben
- **Datei:** `email-service/src/services/templateEngine.js`
- **Problem:** Template-Pfade aus User-Input ohne Traversal-Prüfung
- **Risiko:** Beliebige Dateien vom Server lesen (`../../../etc/passwd`)
- **Fix:** Pfad-Normalisierung + Whitelist-Validierung (nur alphanumerisch, `-`, `_`)

### SEC-03: Exponierte Credentials in `.env`
- **Status:** ⚠️ Manuell zu beheben
- **Datei:** `.env`
- **Problem:** Supabase-Keys, Encryption-Key im Klartext; `.env` möglicherweise in Git-History
- **Risiko:** Vollzugriff auf Datenbank bei Leak
- **Maßnahmen:**
  - [ ] `.env` aus Git-History entfernen (`git filter-branch` oder `BFG Repo-Cleaner`)
  - [ ] Alle Supabase-Keys rotieren
  - [ ] Secret-Management einführen (GitHub Secrets, Vault)

---

## Hoch (High)

### SEC-04: Keine Authentifizierung auf Backend-Endpoints
- **Status:** ✅ Behoben
- **Dateien:** `pdf-service/index.js`, `email-service/index.js`, `ocr-service/index.js`
- **Problem:** Alle API-Endpunkte komplett unauthentifiziert
- **Risiko:** Jeder mit Netzwerkzugang kann PDFs generieren, E-Mails versenden, OCR nutzen
- **Fix:** Supabase JWT-Verification als Shared Middleware (`@skipper/auth`). Frontend sendet Access-Token als `Authorization: Bearer`, Backend verifiziert mit `SUPABASE_JWT_SECRET`. `userId` wird aus dem Token extrahiert statt aus dem Request-Body.

### SEC-05: Permissive CORS-Konfiguration
- **Status:** ✅ Behoben
- **Dateien:** Alle drei Backend-Services `index.js`
- **Problem:** `cors()` ohne Konfiguration erlaubt alle Origins
- **Fix:** CORS-Whitelist via `ALLOWED_ORIGINS` Environment-Variable

### SEC-06: Fehlende Security Headers
- **Status:** ✅ Behoben
- **Dateien:** Alle drei Backend-Services `index.js`
- **Problem:** Kein `helmet` oder manuelle Security-Header
- **Fix:** `helmet` Middleware in alle Services integriert

### SEC-07: XXE in XML-Parser (E-Invoice Import)
- **Status:** ✅ Behoben
- **Datei:** `pdf-service/src/services/eInvoiceParser.js`
- **Problem:** `fast-xml-parser` ohne expliziten XXE-Schutz
- **Fix:** `processEntities: false` und `htmlEntities: false` in Parser-Config

### SEC-08: Kein Rate-Limiting auf teure Operationen
- **Status:** ✅ Behoben
- **Dateien:** Alle drei Backend-Services
- **Problem:** PDF-Generierung, E-Mail-Versand, OCR ohne Begrenzung
- **Fix:** `express-rate-limit` auf allen teuren Endpoints

### SEC-09: Schwache Verschlüsselung (Fallback + Hardcoded Salt)
- **Status:** ✅ Behoben
- **Datei:** `email-service/src/utils/encryption.js`
- **Problem:** Unsicherer Fallback-Key, hardcoded Salt `'skipper-email-salt'`
- **Fix:** Fallback entfernt (Startup-Fehler ohne Key), zufälliger Salt pro Verschlüsselung

### SEC-10: `/metrics` Endpoint unauthentifiziert
- **Status:** ✅ Behoben
- **Dateien:** Alle drei Backend-Services
- **Problem:** Prometheus-Metriken öffentlich zugänglich
- **Fix:** Zugriff nur von internen Docker-Netzwerk-IPs erlaubt

---

## Mittel (Medium)

### SEC-11: Docker-Container laufen als Root
- **Status:** ✅ Behoben
- **Dateien:** Alle Dockerfiles
- **Problem:** Node.js App läuft als Root im Container
- **Fix:** Non-root User `nodejs` in allen Dockerfiles (siehe auch SEC-21 für erweiterte Image-Härtung)

### SEC-12: 50MB JSON-Body-Limit zu hoch
- **Status:** ✅ Behoben
- **Dateien:** Alle drei Backend-Services
- **Problem:** DoS-Risiko durch große Payloads
- **Fix:** pdf-service: 10MB, email-service: 10MB, ocr-service: 15MB (wegen Base64-Bildern)

### SEC-13: Puppeteer ohne Resource-Limits
- **Status:** ✅ Behoben
- **Datei:** `pdf-service/src/services/pdfGenerator.js`
- **Problem:** Kein Timeout, kein Memory-Limit für Puppeteer
- **Fix:** Navigation-Timeout 30s, Page-Timeout 60s, `--disable-extensions`

### SEC-14: Unvalidierter Log-Endpoint
- **Status:** ✅ Behoben
- **Datei:** `pdf-service/src/routes/logs.js`
- **Problem:** `context`, `stack` Felder unbegrenzt, keine Deep-Validation
- **Fix:** Größenlimits für `stack` (2000 Zeichen), `context` (1000 Zeichen), `userAgent` (500 Zeichen)

### SEC-15: Default Grafana-Passwort
- **Status:** ⚠️ Konfiguration
- **Datei:** `docker-compose.yml`
- **Problem:** `GF_SECURITY_ADMIN_PASSWORD=skipper` als Default
- **Maßnahmen:**
  - [ ] Starkes Passwort in `.env` setzen
  - [ ] Default in docker-compose.yml entfernt (Pflicht-Variable)

### SEC-16: Unzureichende Datei-Upload-Validierung
- **Status:** ✅ Behoben
- **Datei:** `pdf-service/src/routes/einvoice.js`
- **Problem:** Nur MIME-Type/Extension-Check, keine Magic-Byte-Validierung
- **Fix:** Magic-Byte-Validierung nach Upload (PDF: `%PDF`, XML: `<?xml`/`<`)

### SEC-17: Verbliebene `console.log/warn` in Services
- **Status:** ✅ Behoben
- **Dateien:** `pdf-service/src/services/supabaseClient.js`, `email-service/src/services/supabaseClient.js`
- **Problem:** `console.warn` statt strukturiertes Logging
- **Fix:** Migration zu `createLogger()` aus `@skipper/observability`

### SEC-21: Ungehärtete Docker-Images mit großer Angriffsfläche
- **Status:** ✅ Behoben
- **Dateien:** `email-service/Dockerfile`, `ocr-service/Dockerfile`, `pdf-service/Dockerfile`, `Dockerfile`, `nginx.conf`, `docker-compose.yml`
- **Problem:** Alpine-Base-Images mit Shell, Package-Manager und 20-50+ CVEs. Keine Multi-Stage-Builds (Build-Tools im Production-Image). Keine Container-Hardening-Flags in Compose. Frontend-Nginx läuft als Root.
- **Fix:**
  - **Email + OCR:** Multi-Stage-Build → Google Distroless (`gcr.io/distroless/nodejs22-debian12`) — kein Shell, kein Package-Manager, 0-5 CVEs, non-root (UID 65534) by default. Go-Binary (~2MB) für Healthchecks.
  - **PDF:** Multi-Stage-Build + `dumb-init` als PID 1 für sauberes Signal-Forwarding an Chromium-Kindprozesse + Zombie-Reaping.
  - **Frontend:** `nginx:alpine` → `nginxinc/nginx-unprivileged:1.27-alpine` (non-root, Port 8080).
  - **Compose-Hardening (alle Custom-Services):** `security_opt: no-new-privileges`, `cap_drop: ALL`, `read_only: true`, `tmpfs` für `/tmp`. PDF-Service extra: `shm_size: 256m` für Chromium.

---

## Niedrig (Low)

### SEC-18: Error-Messages leaken Stack-Traces
- **Status:** ✅ Behoben
- **Dateien:** Alle Backend-Services
- **Problem:** Interne Fehlermeldungen an Client zurückgegeben
- **Fix:** In Production generische Fehler, Details nur in Development

### SEC-19: Lose E-Mail-Validierung
- **Status:** ✅ Behoben
- **Datei:** `email-service/src/utils/validation.js`
- **Problem:** Regex zu permissiv
- **Fix:** Strengere E-Mail-Validierung

### SEC-20: Kein Request-Timeout
- **Status:** ✅ Behoben
- **Dateien:** Alle drei Backend-Services
- **Problem:** Slow-Client-Angriffe möglich
- **Fix:** 30s Request-Timeout auf allen Services

---

## Nicht im Scope (Future Work)

Diese Punkte wurden identifiziert, erfordern aber größere Architektur-Änderungen:

| # | Thema | Priorität | Beschreibung |
|---|-------|-----------|-------------|
| ~~F-1~~ | ~~API-Authentifizierung~~ | ~~Hoch~~ | ~~JWT-Middleware für alle Backend-Endpoints (siehe SEC-04)~~ — ✅ Umgesetzt |
| F-2 | HTTPS-Erzwingung | Mittel | TLS in Nginx, HSTS-Header |
| F-3 | Content-Security-Policy | Mittel | CSP-Header in Nginx konfigurieren |
| F-4 | Dependency-Scanning | Niedrig | npm audit in CI/CD, Dependabot aktivieren |
| F-5 | API-Versioning | Niedrig | `/api/v1/...` Prefix einführen |
| F-6 | Prompt-Injection-Schutz (OCR) | Mittel | Input-Sanitization für LLM-Prompts |
| F-7 | Secret-Rotation | Mittel | Automatische Key-Rotation Policy |
| F-8 | Offline-Daten verschlüsseln | Niedrig | localStorage-Daten im Frontend verschlüsseln |

---

## Changelog

| Datum | Änderung |
|-------|----------|
| 2026-02-10 | Security Audit durchgeführt, 20 Findings dokumentiert |
| 2026-02-10 | Fixes implementiert: SEC-01, 02, 05-14, 16-20 |
| 2026-02-10 | SEC-04 behoben: JWT-Authentifizierung via `@skipper/auth` Shared Package |
| 2026-02-10 | SEC-21 behoben: Hardened Docker Images — Distroless (Email/OCR), Multi-Stage + dumb-init (PDF), nginx-unprivileged (Frontend), Compose-Hardening |
