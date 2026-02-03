-- Migration: Benutzerdefinierte Kategorien für Ausgaben
-- Datum: 2026-02-03

-- Kategorien-Tabelle erstellen
CREATE TABLE IF NOT EXISTS categories (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#6B7280',
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, name)
);

-- RLS aktivieren
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view own categories"
  ON categories FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own categories"
  ON categories FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own categories"
  ON categories FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own categories"
  ON categories FOR DELETE
  USING (auth.uid() = user_id);

-- Index für Performance
CREATE INDEX idx_categories_user_id ON categories(user_id);

-- Trigger für updated_at
CREATE TRIGGER update_categories_updated_at
  BEFORE UPDATE ON categories
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Funktion zum Initialisieren der Standard-Kategorien für neue User
CREATE OR REPLACE FUNCTION initialize_default_categories()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO categories (user_id, name, color, sort_order) VALUES
    (NEW.id, 'Fortbildung', '#3B82F6', 1),
    (NEW.id, 'Reisekosten', '#10B981', 2),
    (NEW.id, 'Unterkunft', '#F59E0B', 3),
    (NEW.id, 'Arbeitsmittel', '#8B5CF6', 4),
    (NEW.id, 'Versicherung', '#EF4444', 5),
    (NEW.id, 'Kleidung (anteilig)', '#EC4899', 6),
    (NEW.id, 'Sonstige', '#6B7280', 7);
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger: Standard-Kategorien bei User-Erstellung
-- Hinweis: Nur ausführen wenn noch nicht existiert
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created_categories'
  ) THEN
    CREATE TRIGGER on_auth_user_created_categories
      AFTER INSERT ON auth.users
      FOR EACH ROW
      EXECUTE FUNCTION initialize_default_categories();
  END IF;
END $$;

-- Bestehende User: Standard-Kategorien hinzufügen (falls noch keine vorhanden)
INSERT INTO categories (user_id, name, color, sort_order)
SELECT u.id, c.name, c.color, c.sort_order
FROM auth.users u
CROSS JOIN (
  VALUES
    ('Fortbildung', '#3B82F6', 1),
    ('Reisekosten', '#10B981', 2),
    ('Unterkunft', '#F59E0B', 3),
    ('Arbeitsmittel', '#8B5CF6', 4),
    ('Versicherung', '#EF4444', 5),
    ('Kleidung (anteilig)', '#EC4899', 6),
    ('Sonstige', '#6B7280', 7)
) AS c(name, color, sort_order)
WHERE NOT EXISTS (
  SELECT 1 FROM categories cat WHERE cat.user_id = u.id
)
ON CONFLICT (user_id, name) DO NOTHING;
