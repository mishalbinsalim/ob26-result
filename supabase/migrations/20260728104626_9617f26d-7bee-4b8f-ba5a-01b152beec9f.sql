CREATE POLICY "Anyone can upload a result card"
ON storage.objects FOR INSERT TO anon, authenticated
WITH CHECK (bucket_id = 'result-cards');