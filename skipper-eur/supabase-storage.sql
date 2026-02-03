-- Skipper EÜR - Storage Policies für Belege
-- WICHTIG: Führe dieses Script erst aus, NACHDEM du den Storage Bucket erstellt hast!

-- ============================================
-- STORAGE POLICIES FÜR RECEIPTS BUCKET
-- ============================================

-- Policy: User können ihre eigenen Dateien hochladen
CREATE POLICY "Users can upload own receipts"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'receipts' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- Policy: User können ihre eigenen Dateien lesen/herunterladen
CREATE POLICY "Users can view own receipts"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'receipts' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- Policy: User können ihre eigenen Dateien löschen
CREATE POLICY "Users can delete own receipts"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'receipts' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );
