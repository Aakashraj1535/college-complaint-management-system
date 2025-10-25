-- Setup Category-Based Faculty System
-- This allows faculty to specialize in specific complaint categories

-- STEP 1: Add category specialization to profiles table
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS category_specialization TEXT;

-- STEP 2: Create category mapping for faculty specializations
-- These match the categories students can select
CREATE TABLE IF NOT EXISTS public.faculty_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_name TEXT UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- STEP 3: Insert available faculty categories
INSERT INTO public.faculty_categories (category_name, description) VALUES
('Infrastructure - Hostel', 'Hostel facilities, rooms, mess, accommodation issues'),
('Infrastructure - Classroom', 'Classroom facilities, furniture, equipment issues'),
('Infrastructure - Lab', 'Laboratory equipment, software, maintenance issues'),
('Academic - Course', 'Course content, curriculum, academic material issues'),
('Academic - Exam', 'Examination, grading, assessment related issues'),
('Academic - Faculty', 'Faculty behavior, teaching quality, academic guidance'),
('Administrative - Fee', 'Fee payment, billing, financial administrative issues'),
('Administrative - Certificate', 'Certificate issuance, documentation, records'),
('Administrative - Library', 'Library services, books, digital resources'),
('IT Services', 'Network, WiFi, computer systems, portal issues'),
('Canteen & Mess', 'Food quality, canteen services, dining facilities'),
('Security', 'Campus security, safety, access control issues'),
('Others', 'General issues not covered by other categories')
ON CONFLICT (category_name) DO NOTHING;

-- STEP 4: Update suggest_department function to use category directly
DROP FUNCTION IF EXISTS public.suggest_department(TEXT, TEXT);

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
  
  -- Infrastructure - Lab keywords
  IF combined_text ~ '(lab|laboratory|computer|software|equipment|machine|experiment)' THEN
    RETURN 'Infrastructure - Lab';
  END IF;
  
  -- Infrastructure - Classroom keywords
  IF combined_text ~ '(classroom|class|room|projector|board|furniture|desk|chair)' THEN
    RETURN 'Infrastructure - Classroom';
  END IF;
  
  -- Infrastructure - Hostel keywords
  IF combined_text ~ '(hostel|room|bed|mess|food|canteen|accommodation|roommate|warden)' THEN
    RETURN 'Infrastructure - Hostel';
  END IF;
  
  -- Academic - Course keywords
  IF combined_text ~ '(course|curriculum|syllabus|material|content|subject|topic)' THEN
    RETURN 'Academic - Course';
  END IF;
  
  -- Academic - Exam keywords
  IF combined_text ~ '(exam|test|grade|marks|assessment|evaluation|result)' THEN
    RETURN 'Academic - Exam';
  END IF;
  
  -- Academic - Faculty keywords
  IF combined_text ~ '(professor|teacher|faculty|instructor|teaching|guidance)' THEN
    RETURN 'Academic - Faculty';
  END IF;
  
  -- IT Services keywords
  IF combined_text ~ '(wifi|internet|network|portal|website|system|login|password|computer)' THEN
    RETURN 'IT Services';
  END IF;
  
  -- Administrative - Library keywords
  IF combined_text ~ '(library|book|journal|reading|study hall|librarian)' THEN
    RETURN 'Administrative - Library';
  END IF;
  
  -- Administrative - Fee keywords
  IF combined_text ~ '(fee|payment|bill|money|financial|cost|charge)' THEN
    RETURN 'Administrative - Fee';
  END IF;
  
  -- Administrative - Certificate keywords
  IF combined_text ~ '(certificate|document|record|transcript|degree|diploma)' THEN
    RETURN 'Administrative - Certificate';
  END IF;
  
  -- Canteen & Mess keywords
  IF combined_text ~ '(canteen|mess|food|dining|meal|kitchen|cook)' THEN
    RETURN 'Canteen & Mess';
  END IF;
  
  -- Security keywords
  IF combined_text ~ '(security|safety|guard|access|entry|gate|lock)' THEN
    RETURN 'Security';
  END IF;
  
  -- Default to Others
  RETURN 'Others';
END;
$$;

-- STEP 5: Grant permissions
GRANT EXECUTE ON FUNCTION public.suggest_department(TEXT, TEXT) TO authenticated;

-- STEP 6: Update Faculty Dashboard query to use category instead of department
-- Change complaints table to use category for faculty assignment
UPDATE public.complaints 
SET department = category 
WHERE category IS NOT NULL AND category != '';

-- STEP 7: Show available categories for faculty selection
SELECT 'AVAILABLE FACULTY CATEGORIES' as info,
       category_name,
       description
FROM public.faculty_categories
ORDER BY category_name;

-- STEP 8: Test the new suggest_department function
SELECT 'FUNCTION TEST' as info,
       'WiFi Issue' as sample_title,
       public.suggest_department('WiFi Issue', 'The WiFi is not working in the lab') as suggested_category;

SELECT 'FUNCTION TEST 2' as info,
       'Exam Problem' as sample_title,
       public.suggest_department('Exam Problem', 'There was an error in the exam paper') as suggested_category;