# Multi-stage build für optimale Image-Größe

# Stage 1: Build
FROM node:25-alpine AS builder

WORKDIR /app

# Build arguments für Supabase
ARG VITE_SUPABASE_URL
ARG VITE_SUPABASE_ANON_KEY

# Build arguments für PDF Service
ARG VITE_USE_BACKEND_PDF
ARG VITE_PDF_SERVICE_URL

# ARGs als ENV setzen (Vite liest import.meta.env.VITE_*)
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY
ENV VITE_USE_BACKEND_PDF=$VITE_USE_BACKEND_PDF
ENV VITE_PDF_SERVICE_URL=$VITE_PDF_SERVICE_URL

# Package files kopieren
COPY package*.json ./

# Dependencies installieren
RUN npm ci

# Source code kopieren
COPY . .

# Production build erstellen (Vite verwendet die ARGs automatisch)
RUN npm run build

# Stage 2: Production
FROM nginx:alpine

# Nginx config kopieren
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Build files von builder stage kopieren
COPY --from=builder /app/dist /usr/share/nginx/html

# Port exponieren
EXPOSE 80

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost/ || exit 1

# Nginx starten
CMD ["nginx", "-g", "daemon off;"]
