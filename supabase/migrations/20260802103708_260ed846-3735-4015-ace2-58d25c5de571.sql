CREATE UNIQUE INDEX IF NOT EXISTS result_submissions_one_per_user
  ON public.result_submissions (external_user_id)
  WHERE external_user_id IS NOT NULL;