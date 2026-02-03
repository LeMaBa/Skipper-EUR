-- Migration: 13_invoice_templates.sql
-- Invoice Templates für benutzerdefinierte Rechnungs-Layouts

-- Templates Tabelle erstellen
CREATE TABLE IF NOT EXISTS invoice_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,

  name TEXT NOT NULL DEFAULT 'Standard',
  is_default BOOLEAN DEFAULT false,

  -- Template-Inhalt (HTML mit Handlebars-Platzhaltern)
  html_content TEXT NOT NULL,

  -- Style-Einstellungen (JSON)
  style_settings JSONB DEFAULT '{
    "primaryColor": "#3B82F6",
    "secondaryColor": "#6B7280",
    "textColor": "#1F2937",
    "fontFamily": "Helvetica, Arial, sans-serif",
    "fontSize": "10px",
    "logoPosition": "left",
    "logoMaxWidth": "150px",
    "logoMaxHeight": "80px",
    "headerLayout": "modern",
    "footerLayout": "columns",
    "showBankDetails": true,
    "showPageNumbers": true,
    "alternateRowBackground": false
  }',

  -- Logo-Pfad in Supabase Storage
  logo_path TEXT,

  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index für schnelle User-Abfragen
CREATE INDEX IF NOT EXISTS idx_invoice_templates_user_id ON invoice_templates(user_id);

-- Unique Index: Nur ein Default-Template pro User
CREATE UNIQUE INDEX IF NOT EXISTS idx_templates_default
  ON invoice_templates(user_id) WHERE is_default = true;

-- Row Level Security aktivieren
ALTER TABLE invoice_templates ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Lesen: Nur eigene Templates
CREATE POLICY "Users can view own templates"
  ON invoice_templates FOR SELECT
  USING (auth.uid() = user_id);

-- Erstellen: Nur für eigenen User
CREATE POLICY "Users can create own templates"
  ON invoice_templates FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Aktualisieren: Nur eigene Templates
CREATE POLICY "Users can update own templates"
  ON invoice_templates FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Löschen: Nur eigene Templates
CREATE POLICY "Users can delete own templates"
  ON invoice_templates FOR DELETE
  USING (auth.uid() = user_id);

-- Trigger für updated_at
CREATE OR REPLACE FUNCTION update_invoice_templates_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_invoice_templates_updated_at
  BEFORE UPDATE ON invoice_templates
  FOR EACH ROW
  EXECUTE FUNCTION update_invoice_templates_updated_at();

-- Template-ID Spalte zu invoices hinzufügen
ALTER TABLE invoices ADD COLUMN IF NOT EXISTS template_id UUID
  REFERENCES invoice_templates(id) ON DELETE SET NULL;

-- Index für template_id
CREATE INDEX IF NOT EXISTS idx_invoices_template_id ON invoices(template_id);

-- Kommentar für Dokumentation
COMMENT ON TABLE invoice_templates IS 'Benutzerdefinierte Rechnungs-Templates mit HTML/Handlebars und Style-Einstellungen';
COMMENT ON COLUMN invoice_templates.html_content IS 'HTML-Template mit Handlebars-Platzhaltern';
COMMENT ON COLUMN invoice_templates.style_settings IS 'JSON mit Style-Einstellungen (Farben, Schriften, Layout)';
COMMENT ON COLUMN invoice_templates.logo_path IS 'Pfad zum Logo in Supabase Storage';
