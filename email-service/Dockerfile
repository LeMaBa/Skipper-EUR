# Stage 1: Build
FROM node:20-alpine AS builder
WORKDIR /app

# Shared packages + Dependencies
COPY shared/observability /shared/observability
RUN cd /shared/observability && npm ci --omit=dev
COPY shared/auth /shared/auth
RUN cd /shared/auth && npm ci --omit=dev

# Service Dependencies
COPY email-service/package*.json ./
RUN npm ci --omit=dev

# Application code
COPY email-service/ .

# Stage 2: Healthcheck Binary (Go)
FROM golang:1.22-alpine AS healthcheck
WORKDIR /build
RUN printf 'package main\nimport("fmt";"net/http";"os")\nfunc main(){r,e:=http.Get(os.Args[1]);if e!=nil||r.StatusCode!=200{os.Exit(1)};fmt.Println("ok")}' > main.go
RUN CGO_ENABLED=0 go build -ldflags="-s -w" -o /healthcheck main.go

# Stage 3: Production (Distroless)
FROM gcr.io/distroless/nodejs22-debian12
WORKDIR /app
COPY --from=healthcheck /healthcheck /healthcheck
COPY --from=builder /shared /shared
COPY --from=builder /app /app

EXPOSE 3003

HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
  CMD ["/healthcheck", "http://localhost:3003/health"]

CMD ["index.js"]
