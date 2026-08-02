GRANT SELECT ON public.result_submissions TO anon, authenticated;

CREATE POLICY "Anyone can view certificates"
ON public.result_submissions
FOR SELECT
TO anon, authenticated
USING (true);