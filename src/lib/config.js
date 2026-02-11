const env = window.__ENV__ || {};

export const config = {
  SUPABASE_URL: env.VITE_SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL,
  SUPABASE_ANON_KEY: env.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY,
  PDF_SERVICE_URL:
    env.VITE_PDF_SERVICE_URL || import.meta.env.VITE_PDF_SERVICE_URL || 'http://localhost:3002',
  EMAIL_SERVICE_URL:
    env.VITE_EMAIL_SERVICE_URL || import.meta.env.VITE_EMAIL_SERVICE_URL || 'http://localhost:3003',
  OCR_API_URL: env.VITE_OCR_API_URL || import.meta.env.VITE_OCR_API_URL || 'http://localhost:3001',
  USE_BACKEND_PDF:
    (env.VITE_USE_BACKEND_PDF || import.meta.env.VITE_USE_BACKEND_PDF || 'true') === 'true',
};
