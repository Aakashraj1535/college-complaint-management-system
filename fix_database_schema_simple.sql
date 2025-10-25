-- Simple database fix - just add missing columns
-- Run this SQL in your Supabase SQL Editor

-- 1. Add missing columns to complaints table
ALTER TABLE public.complaints 
ADD COLUMN IF NOT EXISTS category TEXT,
ADD COLUMN IF NOT EXISTS priority TEXT DEFAULT 'medium',
ADD COLUMN IF NOT EXISTS is_anonymous BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS attachments TEXT[];

-- 2. Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_complaints_category ON public.complaints(category);
CREATE INDEX IF NOT EXISTS idx_complaints_priority ON public.complaints(priority);
CREATE INDEX IF NOT EXISTS idx_complaints_is_anonymous ON public.complaints(is_anonymous);

-- 3. Grant permissions (if needed)
GRANT EXECUTE ON FUNCTION public.suggest_department(TEXT, TEXT) TO authenticated;

-- 4. Verify the changes
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'complaints' AND table_schema = 'public'
ORDER BY ordinal_position;