# Maintenance Roadmap - Skipper-EUR

> Identifiziert am 10.02.2026. Dieses Dokument trackt technische Schulden und Maintenance-Aufgaben.

---

## Übersicht

| Priorität | Gefunden | Erledigt | Offen |
|-----------|----------|----------|-------|
| **Sofort** | 4 | 4 | 0 |
| **Kurzfristig** | 3 | 3 | 0 |
| **Mittelfristig** | 4 | 0 | 4 |
| **Gesamt** | **11** | **7** | **4** |

---

## Sofort (blockt Produktarbeit)

### MNT-01: CI/CD ist kaputt (Branch-Mismatch + fehlende Scripts)
- **Status:** ✅ Behoben
- **Datei:** `.github/workflows/ci.yml`
- **Problem:** CI triggert auf `main`/`develop`, aber Repo nutzt `master`. Außerdem referenziert CI `npm run test` und `npm run type-check`, die im root `package.json` nicht existieren.
- **Fix:** Branches auf `master` geändert, `type-check` Step entfernt, `test` verweist auf Vitest. Separater `backend-tests` Job mit Matrix-Strategie für alle 3 Services. Docker-Test-Port auf 8080 aktualisiert.

### MNT-02: Keine Tests im Frontend
- **Status:** ✅ Behoben
- **Dateien:** `src/`, `package.json`, `vite.config.js`
- **Problem:** 0 Testdateien, kein Test-Runner (Vitest/Jest), kein `test`-Script.
- **Fix:** Vitest + @testing-library/react + jsdom aufgesetzt. `npm run test` Script hinzugefügt. Tests für `authFetch` (8 Tests) und `eInvoiceImportService` (5 Tests) geschrieben. 13 Tests grün.

### MNT-03: OCR-Service hat keine Tests
- **Status:** ✅ Behoben
- **Dateien:** `ocr-service/tests/`, `ocr-service/package.json`
- **Problem:** pdf-service hat 2, email-service hat 3 Testdateien — ocr-service hat 0.
- **Fix:** Jest + Supertest installiert, `test` Script hinzugefügt. Tests für Health-Endpoint (2 Tests), OCR-Routes (5 Tests) und Input-Validierung (3 Tests) geschrieben. 10 Tests grün.

### MNT-04: Fehlende `package-lock.json` in `shared/observability`
- **Status:** ✅ Behoben
- **Datei:** `shared/observability/`
- **Problem:** `npm ci` schlägt fehl, nicht-reproduzierbare Builds.
- **Fix:** Lock-File generiert. Alle Dockerfiles auf `npm ci` für `shared/observability` umgestellt.

---

## Kurzfristig (nächster Sprint)

### MNT-05: Kein Prettier, kein Linting für Backend
- **Status:** ✅ Behoben
- **Problem:** ESLint nur im Frontend. Kein Prettier-Config. Keine Pre-commit-Hooks.
- **Fix:** Prettier (`.prettierrc`) + `eslint-config-prettier` im Root. ESLint-Configs für alle 3 Backend-Services (CommonJS-kompatibel). `lint` Scripts hinzugefügt. Husky + lint-staged für Pre-commit-Hooks: Prettier + ESLint auf geänderten Dateien.

### MNT-06: Dependency-Updates
- **Status:** ✅ Behoben (Patch/Minor)
- **Problem:** Patch-Updates offen (`fast-xml-parser`). Major-Updates verfügbar (Tailwind 4, Express 5, Jest 30).
- **Fix:** Patch/Minor-Updates durchgeführt: `@vitejs/plugin-react` 5.1.3→5.1.4, `fast-xml-parser` 5.3.4→5.3.5, `@supabase/supabase-js` 2.94→2.95. Major-Updates (Express 5, Tailwind 4, Jest 30, nodemailer 8) zurückgestellt — erfordern Migration und bessere Testabdeckung.

### MNT-07: `.env.example` unvollständig
- **Status:** ✅ Behoben
- **Datei:** `.env.example`
- **Problem:** `VITE_OCR_API_URL` wird im Code verwendet, fehlt in `.env.example`.
- **Fix:** `VITE_OCR_API_URL=http://localhost:3001` hinzugefügt. Alle 6 `VITE_*` Variablen jetzt dokumentiert.

---

## Mittelfristig (Future Work)

### MNT-08: TypeScript-Migration
- **Status:** ⬜ Offen
- **Problem:** Projekt ist 100% JavaScript. Kein Type-Checking, eingeschränkte IDE-Unterstützung.
- **Ansatz:** Graduelle Migration — neue Dateien in TS, bestehende schrittweise konvertieren.

### MNT-09: `engines` Feld fehlt in root `package.json`
- **Status:** ⬜ Offen
- **Problem:** Keine Node.js-Versionsanforderung definiert. Docker nutzt Node 20, Backend-Services fordern `>=18`.
- **Fix:** `"engines": { "node": ">=18" }` in root `package.json`.

### MNT-10: LICENSE Datei fehlt
- **Status:** ⬜ Offen
- **Problem:** Keine Lizenz definiert — rechtlich unklar für Contributors/Nutzer.
- **Fix:** Passende Lizenz wählen und `LICENSE` Datei anlegen.

### MNT-11: Security Future Work (aus SECURITY_ROADMAP.md)
- **Status:** ⬜ Offen
- **Themen:**
  - F-2: HTTPS-Erzwingung + HSTS
  - F-3: Content-Security-Policy in Nginx
  - F-6: Prompt-Injection-Schutz für OCR/LLM
  - F-7: Secret-Rotation Policy

---

## Changelog

| Datum | Änderung |
|-------|----------|
| 2026-02-10 | Maintenance-Audit durchgeführt, 11 Punkte dokumentiert |
| 2026-02-10 | MNT-01 bis MNT-04 behoben: CI/CD gefixt, Vitest Frontend-Tests, OCR-Tests, Lock-File |
| 2026-02-10 | MNT-05 bis MNT-07 behoben: Prettier + ESLint + Husky, Dependency-Patches, .env.example komplett |
