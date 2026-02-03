# GitHub Actions - Quick Setup Guide

Schnellanleitung zur Einrichtung der GitHub Actions Workflows für Skipper EÜR.

## ⚡ 5-Minuten Setup

### Schritt 1: Repository auf GitHub erstellen

```bash
# Lokal
cd C:\git\Skipper-EÜR\skipper-eur
git init
git add .
git commit -m "Initial commit with GitHub Actions"

# GitHub Repository erstellen (im Browser)
# Dann:
git remote add origin https://github.com/DEIN-USERNAME/skipper-eur.git
git branch -M main
git push -u origin main
```

### Schritt 2: GitHub Secrets einrichten

**Gehe zu:** Settings → Secrets and variables → Actions

**Klicke auf:** "New repository secret"

**Füge hinzu:**

1. **Name:** `VITE_SUPABASE_URL`
   - **Wert:** `https://dein-project.supabase.co`
   - 📍 **Wo finden:** Supabase Dashboard → Settings → API → Project URL

2. **Name:** `VITE_SUPABASE_ANON_KEY`
   - **Wert:** `eyJhbGciOiJ...` (dein anon key)
   - 📍 **Wo finden:** Supabase Dashboard → Settings → API → anon public key

### Schritt 3: GitHub Container Registry aktivieren

**Gehe zu:** Settings → Actions → General

**Scrolle zu:** "Workflow permissions"

**Wähle:** ✅ Read and write permissions

**Klicke auf:** Save

### Schritt 4: Branch Protection aktivieren (optional aber empfohlen)

**Gehe zu:** Settings → Branches → Add rule

**Branch name pattern:** `main`

**Aktiviere:**
- ✅ Require a pull request before merging
- ✅ Require status checks to pass before merging
  - Wähle: `Tests & Linting`, `Docker Build Test`
- ✅ Require branches to be up to date before merging

**Klicke auf:** Create

### Schritt 5: Ersten Release erstellen

```bash
# Tag erstellen
git tag -a v1.0.0 -m "First release"

# Tag pushen
git push origin v1.0.0
```

**Oder im Browser:**
- Gehe zu **Releases → Draft a new release**
- **Tag:** `v1.0.0`
- **Title:** `Release v1.0.0 - Initial Release`
- **Description:** Erste Version mit Docker Support
- **Publish release**

### Schritt 6: Workflows überprüfen

**Gehe zu:** Actions Tab

Du solltest sehen:
- ✅ "Release - Build & Publish" läuft
- Nach ~15-20 Minuten: Docker Image verfügbar

---

## 🎯 Workflow Features

### Was wurde eingerichtet?

#### 1. **CI Pipeline (Pull Requests)**
- ✅ Automatische Tests bei jedem PR
- ✅ Code Linting & Type Checking
- ✅ Docker Build Test
- ✅ Security Scanning
- ✅ Automatischer PR Kommentar mit Status

#### 2. **Release Pipeline**
- ✅ Docker Image Build (Multi-Platform: amd64, arm64)
- ✅ Push zu GitHub Container Registry
- ✅ Automatisches Versioning (semantic)
- ✅ Deployment Package (.tar.gz)
- ✅ SBOM (Software Bill of Materials)
- ✅ Security Scan des Release Images
- ✅ Automatische Release Notes

#### 3. **Security Scanning**
- ✅ Wöchentliche Dependency Scans
- ✅ CodeQL Static Analysis
- ✅ Docker Image Vulnerability Scanning (Trivy)
- ✅ Secret Detection (Gitleaks)
- ✅ Automatische Issues bei Vulnerabilities

#### 4. **Dependabot**
- ✅ Automatische Dependency Updates
- ✅ NPM Packages (wöchentlich)
- ✅ Docker Base Images (wöchentlich)
- ✅ GitHub Actions (wöchentlich)

---

## 🚀 Verwendung

### Docker Image nach Release verwenden

Nach einem erfolgreichen Release:

```bash
# Pull Image
docker pull ghcr.io/DEIN-USERNAME/skipper-eur:1.0.0

# Oder latest
docker pull ghcr.io/DEIN-USERNAME/skipper-eur:latest

# Run
docker run -d \
  --name skipper-eur \
  -p 3000:80 \
  -e VITE_SUPABASE_URL=your-url \
  -e VITE_SUPABASE_ANON_KEY=your-key \
  ghcr.io/DEIN-USERNAME/skipper-eur:1.0.0
```

### Deployment Package verwenden

```bash
# Download
wget https://github.com/DEIN-USERNAME/skipper-eur/releases/download/v1.0.0/skipper-eur-1.0.0.tar.gz

# Extract
tar -xzf skipper-eur-1.0.0.tar.gz
cd deploy

# Configure
cp .env.example .env
nano .env  # Füge Supabase Credentials ein

# Start
docker-compose up -d
```

---

## 🔐 Sicherheit

### Secrets Management

**❌ Niemals committen:**
- `.env` Dateien
- API Keys
- Passwords
- Private Keys

**✅ Verwende stattdessen:**
- GitHub Secrets für CI/CD
- Environment Variables für Runtime
- `.env.example` als Template (ohne echte Werte)

### GitHub Security Features aktivieren

**Gehe zu:** Settings → Code security and analysis

**Aktiviere:**
- ✅ Dependency graph
- ✅ Dependabot alerts
- ✅ Dependabot security updates
- ✅ Code scanning (CodeQL)
- ✅ Secret scanning

---

## 📊 Monitoring

### Workflow Status

**Actions Tab zeigt:**
- Laufende Workflows
- Erfolgreiche/Fehlgeschlagene Runs
- Execution Time
- Logs

### Security Alerts

**Security Tab zeigt:**
- Dependabot Alerts
- Code Scanning Alerts
- Secret Scanning Alerts

### Container Registry

**Packages Tab zeigt:**
- Veröffentlichte Docker Images
- Tags & Versions
- Image Size
- Pull Statistics

---

## 🐛 Troubleshooting

### "Secrets not found"

**Problem:** Build schlägt fehl mit "VITE_SUPABASE_URL not found"

**Lösung:**
1. Gehe zu Settings → Secrets and variables → Actions
2. Prüfe ob Secrets existieren (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY)
3. Secrets dürfen keine Leerzeichen am Anfang/Ende haben

### "Push to registry failed"

**Problem:** Docker Image kann nicht gepusht werden

**Lösung:**
1. Settings → Actions → General
2. Workflow permissions → "Read and write permissions"
3. Save

### "Tests failed"

**Problem:** CI Pipeline schlägt fehl

**Lösung:**
1. Prüfe lokale Tests: `npm test`
2. Prüfe Linting: `npm run lint`
3. Prüfe Build: `npm run build`
4. Fix Errors, commit, push

### "Security scan found vulnerabilities"

**Problem:** Trivy findet Schwachstellen

**Lösung:**
1. Gehe zu Security Tab → Code scanning alerts
2. Review Alerts
3. Update Dependencies: `npm update`
4. Update Docker base image
5. Neuen Commit/Release erstellen

---

## 🔄 Workflow Updates

### Workflow-Dateien ändern

Bearbeite `.github/workflows/*.yml`:

```bash
# Nach Änderung
git add .github/workflows/
git commit -m "Update CI workflow"
git push
```

### Neue Secrets hinzufügen

1. Settings → Secrets and variables → Actions
2. New repository secret
3. Name + Value eingeben
4. Workflow-Datei updaten um Secret zu verwenden:

```yaml
env:
  MY_NEW_SECRET: ${{ secrets.MY_NEW_SECRET }}
```

---

## 📚 Weitere Dokumentation

- [Workflows im Detail](WORKFLOWS.md)
- [Docker Deployment](../DOCKER.md)
- [Supabase Setup](../docs/SUPABASE.md)

---

## 💡 Tipps

### Semantic Versioning

```bash
# Bug Fix
git tag v1.0.1

# New Feature
git tag v1.1.0

# Breaking Change
git tag v2.0.0
```

### Draft Releases

Erstelle Draft Releases für Testing:
- Releases → Draft a new release
- ✅ Set as a pre-release
- Publish

### Workflow Re-runs

Failed Workflow neu starten:
- Actions Tab → Failed Run → Re-run jobs

### Local Testing

Teste Workflows lokal mit [act](https://github.com/nektos/act):

```bash
# Install act
choco install act-cli

# Run workflow
act -j test
```

---

**Setup abgeschlossen! 🎉**

Deine GitHub Actions sind jetzt aktiv und bereit!
