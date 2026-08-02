-- 1) Hide result_card_url from public reads via column-level grants
REVOKE SELECT ON public.result_submissions FROM anon, authenticated;

GRANT SELECT (id, certificate_name, school_name, preparation_type, exam_name, class_name, total_marks, exam_total_marks, class_position, created_at)
  ON public.result_submissions TO anon, authenticated;

GRANT ALL ON public.result_submissions TO service_role;

-- 2) Storage: restrict uploads, deny read/update/delete to clients
DROP POLICY IF EXISTS "Anyone can upload a result card" ON storage.objects;

CREATE POLICY "Anyone can upload a result card"
  ON storage.objects FOR INSERT TO anon, authenticated
  WITH CHECK (bucket_id = 'result-cards' AND position('/' in name) = 0);

CREATE POLICY "Result cards are not client readable"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id <> 'result-cards');

CREATE POLICY "Result cards cannot be modified by clients"
  ON storage.objects FOR UPDATE TO anon, authenticated
  USING (bucket_id <> 'result-cards') WITH CHECK (bucket_id <> 'result-cards');

CREATE POLICY "Result cards cannot be deleted by clients"
  ON storage.objects FOR DELETE TO anon, authenticated
  USING (bucket_id <> 'result-cards');