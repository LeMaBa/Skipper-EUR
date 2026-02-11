# Stage 1: Build
FROM node:20-alpine AS builder
WORKDIR /app

# Shared packages + Dependencies
COPY shared/observability /shared/observability
RUN cd /shared/observability && npm ci --omit=dev
COPY shared/auth /shared/auth
RUN cd /shared/auth && npm ci --omit=dev

# Service Dependencies
COPY pdf-service/package*.json ./
RUN npm ci --omit=dev

# Application code
COPY pdf-service/ .

# Stage 2: Production
FROM node:20-alpine
RUN apk add --no-cache chromium nss freetype harfbuzz ca-certificates \
    ttf-freefont font-noto font-noto-emoji dumb-init \
    && rm -rf /var/cache/apk/* /tmp/*

ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser
ENV NODE_ENV=production

WORKDIR /app
COPY --from=builder /shared /shared
COPY --from=builder /app /app

RUN addgroup -g 1001 -S nodejs && adduser -S nodejs -u 1001 \
    && chown -R nodejs:nodejs /app /shared
USER nodejs

EXPOSE 3002

HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
  CMD wget --quiet --tries=1 --spider http://localhost:3002/health || exit 1

ENTRYPOINT ["dumb-init", "--"]
CMD ["node", "index.js"]
