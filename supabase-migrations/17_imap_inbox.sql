-- ============================================================
-- IMAP Inbox: E-Mail-Rechnungsempfang
-- ============================================================

-- IMAP-Felder zu email_settings hinzufügen
ALTER TABLE email_settings ADD COLUMN IF NOT EXISTS imap_host TEXT;
ALTER TABLE email_settings ADD COLUMN IF NOT EXISTS imap_port INTEGER DEFAULT 993;
ALTER TABLE email_settings ADD COLUMN IF NOT EXISTS imap_secure BOOLEAN DEFAULT true;
ALTER TABLE email_settings ADD COLUMN IF NOT EXISTS imap_user TEXT;
ALTER TABLE email_settings ADD COLUMN IF NOT EXISTS imap_password_encrypted TEXT;
ALTER TABLE email_settings ADD COLUMN IF NOT EXISTS imap_enabled BOOLEAN DEFAULT false;
ALTER TABLE email_settings ADD COLUMN IF NOT EXISTS imap_folder TEXT DEFAULT 'INBOX';
ALTER TABLE email_settings ADD COLUMN IF NOT EXISTS imap_poll_interval INTEGER DEFAULT 300;
ALTER TABLE email_settings ADD COLUMN IF NOT EXISTS imap_last_poll TIMESTAMPTZ;

-- Neue Tabelle: inbox_messages
CREATE TABLE IF NOT EXISTS inbox_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  message_uid TEXT NOT NULL,
  from_address TEXT NOT NULL,
  from_name TEXT,
  subject TEXT,
  date TIMESTAMPTZ,
  body_text TEXT,
  attachments JSONB DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'imported', 'dismissed')),
  parsed_expense_data JSONB,
  imported_expense_id UUID,
  message_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Deduplizierung: gleiche Mail pro User nur einmal
CREATE UNIQUE INDEX IF NOT EXISTS idx_inbox_messages_user_uid
  ON inbox_messages(user_id, message_uid);

-- Schnelle Abfragen nach Status
CREATE INDEX IF NOT EXISTS idx_inbox_messages_status
  ON inbox_messages(user_id, status);

-- Updated-at Trigger
CREATE OR REPLACE FUNCTION update_inbox_messages_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_inbox_messages_updated_at ON inbox_messages;
CREATE TRIGGER trigger_inbox_messages_updated_at
  BEFORE UPDATE ON inbox_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_inbox_messages_updated_at();

-- RLS aktivieren
ALTER TABLE inbox_messages ENABLE ROW LEVEL SECURITY;

-- RLS Policies: User sieht/bearbeitet nur eigene Einträge
CREATE POLICY inbox_messages_select ON inbox_messages
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY inbox_messages_insert ON inbox_messages
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY inbox_messages_update ON inbox_messages
  FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY inbox_messages_delete ON inbox_messages
  FOR DELETE USING (auth.uid() = user_id);
