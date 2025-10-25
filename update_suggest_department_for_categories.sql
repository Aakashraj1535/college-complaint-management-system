-- Update suggest_department function to return exact category names
-- This ensures proper routing to faculty specializations

-- STEP 1: Drop and recreate the function with exact category matching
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
  IF combined_text ~ '(lab|laboratory|computer|software|equipment|machine|experiment|programming|coding)' THEN
    RETURN 'Infrastructure - Lab';
  END IF;
  
  -- Infrastructure - Classroom keywords
  IF combined_text ~ '(classroom|class|room|projector|board|furniture|desk|chair|lecture|teaching)' THEN
    RETURN 'Infrastructure - Classroom';
  END IF;
  
  -- Infrastructure - Hostel keywords
  IF combined_text ~ '(hostel|room|bed|accommodation|roommate|warden|dormitory)' THEN
    RETURN 'Infrastructure - Hostel';
  END IF;
  
  -- Academic - Course keywords
  IF combined_text ~ '(course|curriculum|syllabus|material|content|subject|topic|academic)' THEN
    RETURN 'Academic - Course';
  END IF;
  
  -- Academic - Exam keywords
  IF combined_text ~ '(exam|test|grade|marks|assessment|evaluation|result|examination)' THEN
    RETURN 'Academic - Exam';
  END IF;
  
  -- Academic - Faculty keywords
  IF combined_text ~ '(professor|teacher|faculty|instructor|teaching|guidance|staff)' THEN
    RETURN 'Academic - Faculty';
  END IF;
  
  -- IT Services keywords
  IF combined_text ~ '(wifi|internet|network|portal|website|system|login|password|computer|server)' THEN
    RETURN 'IT Services';
  END IF;
  
  -- Administrative - Library keywords
  IF combined_text ~ '(library|book|journal|reading|study hall|librarian|reference)' THEN
    RETURN 'Administrative - Library';
  END IF;
  
  -- Administrative - Fee keywords
  IF combined_text ~ '(fee|payment|bill|money|financial|cost|charge|tuition)' THEN
    RETURN 'Administrative - Fee';
  END IF;
  
  -- Administrative - Certificate keywords
  IF combined_text ~ '(certificate|document|record|transcript|degree|diploma|verification)' THEN
    RETURN 'Administrative - Certificate';
  END IF;
  
  -- Canteen & Mess keywords
  IF combined_text ~ '(canteen|mess|food|dining|meal|kitchen|cook|cafeteria)' THEN
    RETURN 'Canteen & Mess';
  END IF;
  
  -- Security keywords
  IF combined_text ~ '(security|safety|guard|access|entry|gate|lock|protection)' THEN
    RETURN 'Security';
  END IF;
  
  -- Default to Others
  RETURN 'Others';
END;
$$;

-- STEP 2: Grant permissions
GRANT EXECUTE ON FUNCTION public.suggest_department(TEXT, TEXT) TO authenticated;

-- STEP 3: Test the updated function with various inputs
SELECT 'FUNCTION TEST - Canteen' as test_case,
       public.suggest_department('Food Issue', 'The food in the canteen is not good quality') as result;

SELECT 'FUNCTION TEST - IT' as test_case,
       public.suggest_department('WiFi Problem', 'WiFi is not working in the computer lab') as result;

SELECT 'FUNCTION TEST - Infrastructure' as test_case,
       public.suggest_department('Classroom Issue', 'The projector in classroom 101 is broken') as result;

SELECT 'FUNCTION TEST - Academic' as test_case,
       public.suggest_department('Exam Problem', 'There was an error in the exam question paper') as result;

-- STEP 4: Verify all categories are covered
SELECT 'AVAILABLE CATEGORIES' as info,
       category_name
FROM public.faculty_categories
ORDER BY category_name;