-- Add missing columns to complaints table
ALTER TABLE public.complaints 
ADD COLUMN IF NOT EXISTS category TEXT,
ADD COLUMN IF NOT EXISTS priority TEXT DEFAULT 'medium',
ADD COLUMN IF NOT EXISTS is_anonymous BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS attachments TEXT[];

-- Create priority enum for better data integrity
CREATE TYPE public.complaint_priority AS ENUM ('low', 'medium', 'high', 'urgent');

-- Update priority column to use enum (after adding data)
-- We'll keep it as TEXT for now to avoid migration issues

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_complaints_category ON public.complaints(category);
CREATE INDEX IF NOT EXISTS idx_complaints_priority ON public.complaints(priority);
CREATE INDEX IF NOT EXISTS idx_complaints_is_anonymous ON public.complaints(is_anonymous);

-- Update RLS policies to handle new columns
-- No changes needed as existing policies cover the new columns

-- Ensure the suggest_department function exists and is accessible
-- Re-create the function to ensure it's properly deployed
CREATE OR REPLACE FUNCTION public.suggest_department(complaint_title TEXT, complaint_description TEXT)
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

-- Grant execute permission on the function
GRANT EXECUTE ON FUNCTION public.suggest_department(TEXT, TEXT) TO authenticated;