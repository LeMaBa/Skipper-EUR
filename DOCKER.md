# Docker Deployment - Skipper EÜR

Dieses Dokument beschreibt, wie Sie die Skipper EÜR App lokal mit Docker bereitstellen.

## 📋 Voraussetzungen

- **Docker** installiert ([Download](https://www.docker.com/products/docker-desktop))
- **Docker Compose** installiert (meist in Docker Desktop enthalten)
- **Supabase Account** mit erstelltem Projekt ([supabase.com](https://supabase.com))

## 🚀 Schnellstart

### 1. Environment Variables konfigurieren

Kopiere `.env.example` zu `.env`:

```bash
cp .env.example .env
```

Öffne `.env` und füge deine Supabase Credentials ein:

```env
VITE_SUPABASE_URL=https://dein-project.supabase.co
VITE_SUPABASE_ANON_KEY=dein-anon-key-hier
```

**Wo finde ich meine Supabase Credentials?**
1. Gehe zu [Supabase Dashboard](https://supabase.com/dashboard)
2. Öffne dein Projekt
3. Navigiere zu **Settings → API**
4. Kopiere:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon/public key** → `VITE_SUPABASE_ANON_KEY`

### 2. App mit Docker Compose starten

```bash
docker-compose up -d
```

Das wars! Die App läuft jetzt auf **http://localhost:3000**

### 3. Logs anzeigen (optional)

```bash
docker-compose logs -f
```

### 4. App stoppen

```bash
docker-compose down
```

## 🛠️ Manuelle Docker Commands

Falls du Docker Compose nicht verwenden möchtest:

### Image bauen

```bash
docker build -t skipper-eur:latest .
```

**Wichtig:** Die `.env` Datei muss existieren, da die Build-Args beim Build verwendet werden!

### Container starten

```bash
docker run -d \
  --name skipper-eur-app \
  -p 3000:80 \
  --env-file .env \
  skipper-eur:latest
```

### Container stoppen

```bash
docker stop skipper-eur-app
docker rm skipper-eur-app
```

## 🔍 Troubleshooting

### App startet nicht / 404 Error

**Problem:** Container läuft, aber Browser zeigt 404

**Lösung:**
- Prüfe ob der Build erfolgreich war: `docker logs skipper-eur-app`
- Prüfe ob `.env` Datei korrekt ist
- Rebuild das Image: `docker-compose build --no-cache`

### Supabase Connection Error

**Problem:** "Failed to fetch" oder "Network Error"

**Lösung:**
- Prüfe ob Supabase URL und Key korrekt sind
- Teste die URL im Browser: `https://dein-project.supabase.co`
- Stelle sicher, dass die RLS Policies korrekt konfiguriert sind

### Port 3000 bereits belegt

**Problem:** "Port is already allocated"

**Lösung 1 - Anderen Port verwenden:**
Ändere in `docker-compose.yml`:
```yaml
ports:
  - "8080:80"  # Statt 3000:80
```

**Lösung 2 - Bestehenden Container stoppen:**
```bash
docker ps  # Finde Container ID
docker stop <container-id>
```

### Image zu groß

**Problem:** Docker Image ist > 500MB

**Das sollte nicht passieren!** Unser Multi-Stage Build produziert kleine Images (~50MB).

**Prüfen:**
```bash
docker images skipper-eur
```

**Falls zu groß:**
- Stelle sicher, dass der Multi-Stage Build verwendet wird
- Prüfe `.dockerignore` - `node_modules` sollte excludiert sein
- Rebuild: `docker-compose build --no-cache`

## 📊 Health Check

Der Container hat einen eingebauten Health Check:

```bash
# Health Status prüfen
docker inspect --format='{{.State.Health.Status}}' skipper-eur-app

# Sollte "healthy" zurückgeben
```

Manueller Health Check:
```bash
curl http://localhost:3000/health
# Sollte "healthy" zurückgeben
```

## 🔐 Sicherheit

### Environment Variables

- **NIEMALS** `.env` ins Git committen!
- `.env` ist bereits in `.gitignore`
- Für Production: Verwende Docker Secrets oder Vault

### Supabase Keys

- Der **anon key** ist öffentlich sicher (nur mit RLS Policies)
- **Service Role Key** NIEMALS verwenden!
- Row Level Security (RLS) MUSS aktiviert sein

## 🚢 Production Deployment

Für Production-Deployments empfehlen wir:

### Option 1: Cloud Hosting (empfohlen)
- **Vercel** - Optimiert für Vite/React ([Anleitung](../DEPLOYMENT.md))
- **Netlify** - Einfaches Setup
- **AWS Amplify** - AWS Integration

### Option 2: Docker in Production

Für Docker in Production:

1. **Verwende einen Reverse Proxy** (z.B. Traefik, nginx-proxy)
2. **HTTPS einrichten** (Let's Encrypt)
3. **Environment Variables sicher verwalten** (Docker Secrets, HashiCorp Vault)
4. **Health Checks konfigurieren**
5. **Log Aggregation** (ELK Stack, Grafana Loki)
6. **Monitoring** (Prometheus, Grafana)

**Beispiel: Docker Compose mit Traefik**

```yaml
version: '3.8'

services:
  skipper-eur:
    build: .
    labels:
      - "traefik.enable=true"
      - "traefik.http.routers.skipper.rule=Host(`eur.example.com`)"
      - "traefik.http.routers.skipper.entrypoints=websecure"
      - "traefik.http.routers.skipper.tls.certresolver=letsencrypt"
    networks:
      - traefik-network

networks:
  traefik-network:
    external: true
```

## 📦 Multi-Stage Build

Unser Dockerfile nutzt Multi-Stage Build für optimale Image-Größe:

**Stage 1 (builder):**
- Node.js 20 Alpine
- npm install & build
- ~500MB (wird verworfen)

**Stage 2 (production):**
- nginx Alpine
- Nur dist/ Dateien
- ~50MB (final)

## 🔄 Updates

### App updaten

1. **Code ändern**
2. **Rebuild:**
   ```bash
   docker-compose build
   ```
3. **Restart:**
   ```bash
   docker-compose up -d
   ```

### Dependencies updaten

```bash
# Lokal
npm update

# Image neu bauen
docker-compose build --no-cache
```

## 💡 Tipps

### Development vs. Production

**Development (mit Hot Reload):**
```bash
npm run dev
```

**Production (Docker):**
```bash
docker-compose up -d
```

### Lokale .env für Development

Erstelle `.env.local` für Development:
```env
VITE_SUPABASE_URL=https://dein-project.supabase.co
VITE_SUPABASE_ANON_KEY=dein-anon-key
```

Vite lädt `.env.local` automatisch (höhere Priorität als `.env`)

### Docker Image Cleanup

```bash
# Ungenutzte Images löschen
docker image prune -a

# Alle Container, Images, Volumes löschen (VORSICHT!)
docker system prune -a --volumes
```

## 📞 Support

Bei Problemen:
1. Prüfe die Logs: `docker-compose logs -f`
2. Prüfe Supabase Dashboard → Logs
3. GitHub Issues: [Skipper EÜR Issues](https://github.com/dein-username/skipper-eur/issues)

## 📚 Weitere Dokumentation

- [README.md](./README.md) - Hauptdokumentation
- [Supabase Setup](./docs/SUPABASE.md) - Supabase Konfiguration
- [Deployment Guide](./DEPLOYMENT.md) - Cloud Deployment

---

**Viel Erfolg mit Skipper EÜR! 🚢**
