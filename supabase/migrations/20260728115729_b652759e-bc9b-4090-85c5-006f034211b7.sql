ALTER TABLE public.result_submissions
  ADD COLUMN IF NOT EXISTS class_name text,
  ADD COLUMN IF NOT EXISTS exam_total_marks numeric;