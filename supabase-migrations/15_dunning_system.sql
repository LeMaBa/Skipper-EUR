-- Migration: 15_dunning_system.sql
-- Mahnwesen (Dunning System) fuer Skipper-EUR
-- 3 feste Mahnstufen mit konfigurierbaren Gebuehren

-- Tabelle: Mahnstufen-Konfiguration pro User
CREATE TABLE IF NOT EXISTS dunning_levels (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  level INTEGER NOT NULL CHECK (level BETWEEN 1 AND 3),
  label TEXT NOT NULL,
  description TEXT,
  fee_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  payment_deadline_days INTEGER NOT NULL DEFAULT 7,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, level)
);

-- Tabelle: Mahnhistorie pro Rechnung
CREATE TABLE IF NOT EXISTS dunning_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  invoice_id UUID REFERENCES invoices(id) ON DELETE CASCADE NOT NULL,
  dunning_level INTEGER NOT NULL CHECK (dunning_level BETWEEN 1 AND 3),
  fee_amount DECIMAL(10,2) NOT NULL DEFAULT 0,
  new_deadline DATE,
  email_log_id UUID REFERENCES email_logs(id) ON DELETE SET NULL,
  notes TEXT,
  sent_at TIMESTAMPTZ DEFAULT NOW(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(invoice_id, dunning_level)
);

-- Indizes fuer Performance
CREATE INDEX IF NOT EXISTS idx_dunning_history_invoice ON dunning_history(invoice_id);
CREATE INDEX IF NOT EXISTS idx_dunning_history_user ON dunning_history(user_id);
CREATE INDEX IF NOT EXISTS idx_dunning_history_sent ON dunning_history(sent_at DESC);
CREATE INDEX IF NOT EXISTS idx_dunning_levels_user ON dunning_levels(user_id);

-- Row Level Security aktivieren
ALTER TABLE dunning_levels ENABLE ROW LEVEL SECURITY;
ALTER TABLE dunning_history ENABLE ROW LEVEL SECURITY;

-- RLS Policies fuer dunning_levels
CREATE POLICY "Users can view own dunning levels"
  ON dunning_levels FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own dunning levels"
  ON dunning_levels FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own dunning levels"
  ON dunning_levels FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own dunning levels"
  ON dunning_levels FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies fuer dunning_history
CREATE POLICY "Users can view own dunning history"
  ON dunning_history FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own dunning history"
  ON dunning_history FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own dunning history"
  ON dunning_history FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own dunning history"
  ON dunning_history FOR DELETE
  USING (auth.uid() = user_id);

-- Service Role kann alles (fuer Backend)
CREATE POLICY "Service role can manage dunning_levels"
  ON dunning_levels FOR ALL
  USING (auth.role() = 'service_role');

CREATE POLICY "Service role can manage dunning_history"
  ON dunning_history FOR ALL
  USING (auth.role() = 'service_role');

-- Trigger fuer updated_at auf dunning_levels
CREATE OR REPLACE FUNCTION update_dunning_levels_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER dunning_levels_updated_at
  BEFORE UPDATE ON dunning_levels
  FOR EACH ROW
  EXECUTE FUNCTION update_dunning_levels_updated_at();

-- Funktion: Default-Stufen initialisieren (beim ersten Zugriff)
CREATE OR REPLACE FUNCTION initialize_dunning_levels(p_user_id UUID)
RETURNS VOID AS $$
BEGIN
  -- Nur initialisieren wenn noch keine Stufen existieren
  IF NOT EXISTS (SELECT 1 FROM dunning_levels WHERE user_id = p_user_id) THEN
    INSERT INTO dunning_levels (user_id, level, label, description, fee_amount, payment_deadline_days)
    VALUES
      (p_user_id, 1, 'Zahlungserinnerung', 'Freundliche Erinnerung an die ausstehende Zahlung', 0.00, 14),
      (p_user_id, 2, 'Mahnung', 'Formelle Mahnung mit Mahngebuehr', 5.00, 10),
      (p_user_id, 3, 'Letzte Mahnung', 'Letzte Mahnung vor weiteren Schritten', 10.00, 7);
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Funktion: Dunning-State einer Rechnung abfragen
CREATE OR REPLACE FUNCTION get_invoice_dunning_state(p_invoice_id UUID)
RETURNS JSON AS $$
DECLARE
  v_current_level INTEGER;
  v_next_level INTEGER;
  v_total_fees DECIMAL(10,2);
  v_is_fully_dunned BOOLEAN;
BEGIN
  -- Aktuelle hoechste Mahnstufe ermitteln
  SELECT COALESCE(MAX(dunning_level), 0)
  INTO v_current_level
  FROM dunning_history
  WHERE invoice_id = p_invoice_id;

  -- Naechste Stufe bestimmen
  v_next_level := CASE
    WHEN v_current_level >= 3 THEN NULL
    ELSE v_current_level + 1
  END;

  -- Gesamte Mahngebuehren berechnen
  SELECT COALESCE(SUM(fee_amount), 0)
  INTO v_total_fees
  FROM dunning_history
  WHERE invoice_id = p_invoice_id;

  -- Vollstaendig gemahnt?
  v_is_fully_dunned := v_current_level >= 3;

  RETURN json_build_object(
    'current_level', v_current_level,
    'next_level', v_next_level,
    'total_fees', v_total_fees,
    'is_fully_dunned', v_is_fully_dunned
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
