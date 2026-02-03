# GitHub Actions Workflows

Dieses Projekt nutzt GitHub Actions für CI/CD, Security Scanning und automatische Releases.

## 📋 Übersicht der Workflows

### 1. CI - Pull Request (`ci.yml`)

**Trigger:**
- Pull Requests nach `main` oder `develop`
- Pushes zu `main` oder `develop`

**Jobs:**
1. **Tests & Linting**
   - Code Quality Checks
   - ESLint
   - Type Checking (TypeScript)
   - Unit Tests
   - Build Test

2. **Dependency Security Scan**
   - npm audit
   - Überprüfung auf bekannte Schwachstellen

3. **Docker Build Test**
   - Testet ob Docker Image gebaut werden kann
   - Health Check Test
   - Cache Optimization

4. **Docker Security Scan**
   - Trivy Vulnerability Scanner
   - Ergebnisse in GitHub Security Tab

5. **PR Comment**
   - Automatischer Kommentar mit Build Status

**Dauer:** ~5-10 Minuten

---

### 2. Release - Build & Publish (`release.yml`)

**Trigger:**
- Release veröffentlicht
- Git Tag `v*.*.*` (z.B. `v1.0.0`)

**Jobs:**
1. **Build & Push Docker Image**
   - Multi-platform Build (amd64, arm64)
   - Push zu GitHub Container Registry (ghcr.io)
   - Semantic Versioning Tags:
     - `v1.2.3` (exact version)
     - `v1.2` (minor version)
     - `v1` (major version)
     - `latest` (nur main branch)

2. **Security Scan Released Image**
   - Trivy Scan des veröffentlichten Images
   - Upload zu GitHub Security

3. **Create Deployment Artifacts**
   - Deployment Package erstellen
   - Tar.gz mit docker-compose.yml, nginx.conf, etc.
   - Upload als Release Asset

4. **Update Release Notes**
   - Automatisches Changelog
   - Docker Pull Command
   - Schnellstart-Anleitung

**Dauer:** ~15-20 Minuten

**Output:**
- Docker Image: `ghcr.io/OWNER/REPO:VERSION`
- Deployment Package: `skipper-eur-VERSION.tar.gz`
- SBOM: `sbom.spdx.json`

---

### 3. Security Scanning (`security.yml`)

**Trigger:**
- Wöchentlich (Montags 9:00 UTC)
- Manuell über "Actions" Tab

**Jobs:**
1. **Dependency Scan**
   - npm audit
   - Dependency Review

2. **CodeQL Analysis**
   - Static Code Analysis
   - Security Vulnerability Detection

3. **Docker Image Scan**
   - Latest Image scannen
   - Trivy Vulnerability Scanner

4. **Secret Scanning**
   - Gitleaks - Erkennt versehentlich committete Secrets
   - Git History Scan

5. **Create Security Report**
   - Zusammenfassung aller Scans
   - Automatisches Issue bei Vulnerabilities

**Dauer:** ~10-15 Minuten

---

### 4. Dependabot (`.github/dependabot.yml`)

**Automatische Dependency Updates:**
- **NPM Dependencies:** Wöchentlich (Montag 9:00)
- **Docker Base Images:** Wöchentlich (Montag 10:00)
- **GitHub Actions:** Wöchentlich (Montag 11:00)

**Vorteile:**
- Automatische PRs für Updates
- Gruppierte Updates (Dev vs Production)
- Automatic Security Updates

---

## 🔐 Erforderliche GitHub Secrets

### Repository Secrets einrichten

Gehe zu: **Settings → Secrets and variables → Actions → New repository secret**

#### Erforderliche Secrets:

1. **`VITE_SUPABASE_URL`**
   - Wert: Deine Supabase Project URL
   - Beispiel: `https://xxxxx.supabase.co`
   - Wo: Supabase Dashboard → Settings → API → Project URL

2. **`VITE_SUPABASE_ANON_KEY`**
   - Wert: Dein Supabase anon/public key
   - Beispiel: `eyJhbGc...`
   - Wo: Supabase Dashboard → Settings → API → Project API keys → anon/public

#### Automatisch verfügbare Secrets:

- **`GITHUB_TOKEN`**: Automatisch von GitHub bereitgestellt
  - Berechtigung für Package Registry
  - Berechtigung für Security Tab
  - Berechtigung für PR Comments

---

## 🚀 Verwendung

### Release erstellen

#### Option 1: GitHub UI (empfohlen)

1. Gehe zu **Releases → Draft a new release**
2. **Tag:** `v1.0.0` (semantic versioning!)
3. **Title:** `Release v1.0.0`
4. **Description:** Changelog einfügen
5. **Publish release**

Der `release.yml` Workflow startet automatisch!

#### Option 2: Git CLI

```bash
# Tag erstellen
git tag -a v1.0.0 -m "Release v1.0.0"

# Tag pushen
git push origin v1.0.0
```

Der Workflow startet automatisch nach Push.

---

### Docker Image verwenden

Nach einem Release kannst du das Image so verwenden:

```bash
# Pull from GitHub Container Registry
docker pull ghcr.io/OWNER/REPO:1.0.0

# Oder mit latest
docker pull ghcr.io/OWNER/REPO:latest

# Run
docker run -d -p 3000:80 ghcr.io/OWNER/REPO:1.0.0
```

**Hinweis:** OWNER und REPO durch deine Werte ersetzen!

---

### Deployment Package verwenden

```bash
# Download von Release Page
wget https://github.com/OWNER/REPO/releases/download/v1.0.0/skipper-eur-1.0.0.tar.gz

# Extract
tar -xzf skipper-eur-1.0.0.tar.gz
cd deploy

# Configure
cp .env.example .env
nano .env  # Supabase Credentials eintragen

# Start
docker-compose up -d
```

---

## 🔍 Workflow Monitoring

### Workflow Status anzeigen

- **Actions Tab:** Siehe alle Workflow Runs
- **Pull Request:** Automatischer Status Check
- **Security Tab:** Security Scan Ergebnisse

### Workflow Logs

```bash
# Mit GitHub CLI
gh run list
gh run view <run-id>
gh run watch
```

### Notifications

Konfiguriere Email/Slack Benachrichtigungen:
- **Settings → Notifications**
- Wähle "Actions" Notifications

---

## 🛠️ Troubleshooting

### Build schlägt fehl

**Symptom:** Docker Build Error in CI

**Lösung:**
1. Prüfe GitHub Secrets (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)
2. Prüfe `.env.example` ist korrekt
3. Teste lokal: `docker build .`

### Security Scan schlägt fehl

**Symptom:** Trivy findet Vulnerabilities

**Lösung:**
1. Prüfe Dependabot PRs
2. Update Dependencies: `npm update`
3. Update Docker Base Image (node:20-alpine)

### Release Workflow schlägt fehl

**Symptom:** Push zu GHCR fehlgeschlagen

**Lösung:**
1. Prüfe GITHUB_TOKEN Permissions
2. Gehe zu **Settings → Actions → General**
3. **Workflow permissions:** Read and write permissions

### Dependabot PRs scheitern

**Symptom:** Dependabot PRs können nicht gemerged werden

**Lösung:**
1. Prüfe Branch Protection Rules
2. Stelle sicher CI Workflow läuft durch
3. Review und merge manuell

---

## 📊 Best Practices

### Semantic Versioning

Verwende semantic versioning für Releases:
- **MAJOR** (v2.0.0): Breaking Changes
- **MINOR** (v1.1.0): Neue Features (backward compatible)
- **PATCH** (v1.0.1): Bug Fixes

### Branch Protection

Empfohlene Settings für `main` Branch:
- ✅ Require pull request reviews (1 approver)
- ✅ Require status checks to pass (CI Workflow)
- ✅ Require branches to be up to date
- ✅ Include administrators

### Security

- ✅ Enable Dependabot security updates
- ✅ Enable Secret scanning
- ✅ Enable Code scanning (CodeQL)
- ✅ Review Security Tab wöchentlich

### Performance

- ✅ Cache dependencies (npm, Docker layers)
- ✅ Use GitHub Actions cache
- ✅ Parallelize jobs wo möglich

---

## 🔄 Workflow Customization

### Eigene Checks hinzufügen

Bearbeite `.github/workflows/ci.yml`:

```yaml
- name: Custom Check
  run: npm run my-custom-script
```

### Deployment erweitern

Bearbeite `.github/workflows/release.yml`:

```yaml
- name: Deploy to AWS
  run: ./deploy-to-aws.sh
```

### Notifications hinzufügen

Füge Slack/Discord Notifications hinzu:

```yaml
- name: Slack Notification
  uses: slackapi/slack-github-action@v1
  with:
    webhook: ${{ secrets.SLACK_WEBHOOK }}
    payload: |
      {
        "text": "Build successful!"
      }
```

---

## 📚 Weitere Ressourcen

- [GitHub Actions Dokumentation](https://docs.github.com/actions)
- [Docker Build Push Action](https://github.com/docker/build-push-action)
- [Trivy Security Scanner](https://github.com/aquasecurity/trivy)
- [Dependabot Dokumentation](https://docs.github.com/code-security/dependabot)

---

**Happy Shipping! 🚢**
