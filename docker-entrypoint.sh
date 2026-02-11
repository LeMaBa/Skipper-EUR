#!/bin/sh
mkdir -p /usr/share/nginx/html/runtime
cat <<EOF > /usr/share/nginx/html/runtime/config.js
window.__ENV__ = {
  VITE_SUPABASE_URL: "${VITE_SUPABASE_URL:-}",
  VITE_SUPABASE_ANON_KEY: "${VITE_SUPABASE_ANON_KEY:-}",
  VITE_PDF_SERVICE_URL: "${VITE_PDF_SERVICE_URL:-}",
  VITE_EMAIL_SERVICE_URL: "${VITE_EMAIL_SERVICE_URL:-}",
  VITE_OCR_API_URL: "${VITE_OCR_API_URL:-}",
  VITE_USE_BACKEND_PDF: "${VITE_USE_BACKEND_PDF:-true}"
};
EOF
exec nginx -g 'daemon off;'
