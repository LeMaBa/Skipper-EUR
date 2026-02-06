-- Migration: 14_email_settings_and_logs.sql
-- E-Mail-Einstellungen und Versandprotokoll für Skipper-EUR

-- SMTP-Konfiguration pro User
CREATE TABLE IF NOT EXISTS email_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,

  smtp_host TEXT NOT NULL,
  smtp_port INTEGER DEFAULT 587,
  smtp_secure BOOLEAN DEFAULT false,
  smtp_user TEXT NOT NULL,
  smtp_password_encrypted TEXT NOT NULL,

  from_name TEXT,
  from_email TEXT NOT NULL,
  reply_to TEXT,
  default_cc TEXT,
  default_bcc TEXT,

  is_verified BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- E-Mail-Versandprotokoll
CREATE TABLE IF NOT EXISTS email_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  invoice_id UUID REFERENCES invoices(id) ON DELETE SET NULL,

  to_email TEXT NOT NULL,
  cc_emails TEXT,
  bcc_emails TEXT,
  subject TEXT NOT NULL,
  body_preview TEXT,

  status TEXT DEFAULT 'pending'
    CHECK (status IN ('pending', 'sent', 'failed')),
  error_message TEXT,
  smtp_message_id TEXT,

  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indizes für Performance
CREATE INDEX IF NOT EXISTS idx_email_logs_invoice ON email_logs(invoice_id);
CREATE INDEX IF NOT EXISTS idx_email_logs_user ON email_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_email_logs_status ON email_logs(status);
CREATE INDEX IF NOT EXISTS idx_email_logs_created ON email_logs(created_at DESC);

-- Row Level Security aktivieren
ALTER TABLE email_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies für email_settings
CREATE POLICY "Users can view own email settings"
  ON email_settings FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own email settings"
  ON email_settings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own email settings"
  ON email_settings FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own email settings"
  ON email_settings FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies für email_logs
CREATE POLICY "Users can view own email logs"
  ON email_logs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own email logs"
  ON email_logs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Service Role kann alles (für Backend)
CREATE POLICY "Service role can manage email_settings"
  ON email_settings FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role can manage email_logs"
  ON email_logs FOR ALL
  USING (auth.role() = 'service_role');

-- Trigger für updated_at
CREATE OR REPLACE FUNCTION update_email_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER email_settings_updated_at
  BEFORE UPDATE ON email_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_email_settings_updated_at();
