-- Run this SQL in your Supabase SQL Editor to fix the database schema issues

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

-- 3. Ensure the suggest_department function exists and is accessible
-- Drop any existing versions of the function
DROP FUNCTION IF EXISTS public.suggest_department(TEXT, TEXT);
DROP FUNCTION IF EXISTS public.suggest_department(p_title TEXT, p_description TEXT);

-- Now create the function with correct parameters
CREATE FUNCTION public.suggest_department(complaint_title TEXT, complaint_description TEXT)
RETURNS TEXT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
AS $$
DECLARE
  combined_text TEXT;
BEGIN
  combined_text := LOWER(complaint_title || ' ' || complaint_description);
  
  -- Academic keywords
  IF combined_text ~ '(exam|grade|marks|professor|teacher|class|lecture|course|syllabus|assignment|test)' THEN
    RETURN 'Academic Affairs';
  END IF;
  
  -- Hostel/Accommodation keywords
  IF combined_text ~ '(hostel|room|bed|mess|food|canteen|accommodation|roommate|warden)' THEN
    RETURN 'Hostel & Accommodation';
  END IF;
  
  -- IT/Technical keywords
  IF combined_text ~ '(wifi|internet|computer|lab|software|network|portal|website|system|login|password)' THEN
    RETURN 'IT Services';
  END IF;
  
  -- Library keywords
  IF combined_text ~ '(library|book|journal|reading|study hall|librarian)' THEN
    RETURN 'Library Services';
  END IF;
  
  -- Transport keywords
  IF combined_text ~ '(bus|transport|vehicle|parking|shuttle)' THEN
    RETURN 'Transport';
  END IF;
  
  -- Sports keywords
  IF combined_text ~ '(sports|gym|ground|playground|equipment|fitness)' THEN
    RETURN 'Sports & Recreation';
  END IF;
  
  -- Medical keywords
  IF combined_text ~ '(health|medical|doctor|clinic|hospital|sick|medicine|first aid)' THEN
    RETURN 'Health Services';
  END IF;
  
  -- Facilities/Maintenance keywords
  IF combined_text ~ '(maintenance|repair|broken|electricity|water|plumbing|ac|fan|light|furniture)' THEN
    RETURN 'Facilities & Maintenance';
  END IF;
  
  -- Default to General if no match
  RETURN 'General';
END;
$$;

-- 4. Grant execute permission on the function
GRANT EXECUTE ON FUNCTION public.suggest_department(TEXT, TEXT) TO authenticated;

-- 5. Verify the changes
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'complaints' AND table_schema = 'public'
ORDER BY ordinal_position;