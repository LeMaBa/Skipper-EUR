-- Skipper EÜR - Row Level Security (RLS) Policies
-- Führe dieses SQL-Script im Supabase SQL Editor aus
-- WICHTIG: Erst NACH dem Schema-Script ausführen!

-- ============================================
-- RLS AKTIVIEREN
-- ============================================

ALTER TABLE income ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- ============================================
-- POLICIES FÜR INCOME (Einnahmen)
-- ============================================

-- SELECT: User können nur ihre eigenen Einnahmen sehen
CREATE POLICY "Users can view own income"
  ON income FOR SELECT
  USING (auth.uid() = user_id);

-- INSERT: User können nur für sich selbst Einnahmen erstellen
CREATE POLICY "Users can insert own income"
  ON income FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- UPDATE: User können nur ihre eigenen Einnahmen bearbeiten
CREATE POLICY "Users can update own income"
  ON income FOR UPDATE
  USING (auth.uid() = user_id);

-- DELETE: User können nur ihre eigenen Einnahmen löschen
CREATE POLICY "Users can delete own income"
  ON income FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================
-- POLICIES FÜR EXPENSES (Ausgaben)
-- ============================================

-- SELECT: User können nur ihre eigenen Ausgaben sehen
CREATE POLICY "Users can view own expenses"
  ON expenses FOR SELECT
  USING (auth.uid() = user_id);

-- INSERT: User können nur für sich selbst Ausgaben erstellen
CREATE POLICY "Users can insert own expenses"
  ON expenses FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- UPDATE: User können nur ihre eigenen Ausgaben bearbeiten
CREATE POLICY "Users can update own expenses"
  ON expenses FOR UPDATE
  USING (auth.uid() = user_id);

-- DELETE: User können nur ihre eigenen Ausgaben löschen
CREATE POLICY "Users can delete own expenses"
  ON expenses FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================
-- POLICIES FÜR SETTINGS (Einstellungen)
-- ============================================

-- SELECT: User können nur ihre eigenen Einstellungen sehen
CREATE POLICY "Users can view own settings"
  ON settings FOR SELECT
  USING (auth.uid() = user_id);

-- INSERT: User können nur für sich selbst Einstellungen erstellen
CREATE POLICY "Users can insert own settings"
  ON settings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- UPDATE: User können nur ihre eigenen Einstellungen bearbeiten
CREATE POLICY "Users can update own settings"
  ON settings FOR UPDATE
  USING (auth.uid() = user_id);
