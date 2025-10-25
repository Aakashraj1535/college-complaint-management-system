-- Fix Department Mapping Between Student Complaints and Faculty
-- This maps suggest_department output to actual faculty departments

-- STEP 1: Check current situation
SELECT 'CURRENT SITUATION' as info,
       'Faculty departments:' as label1,
       STRING_AGG(DISTINCT p.department, ', ') as faculty_depts,
       'Complaint departments:' as label2,
       (SELECT STRING_AGG(DISTINCT department, ', ') FROM public.complaints) as complaint_depts
FROM public.profiles p
JOIN public.user_roles ur ON p.user_id = ur.user_id
WHERE ur.role = 'faculty' AND p.department IS NOT NULL;

-- STEP 2: Update suggest_department function to map to actual faculty departments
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
  
  -- Computer Science / IT related keywords
  IF combined_text ~ '(computer|programming|coding|software|algorithm|database|java|python|c\+\+|web|app|system|network|wifi|internet|lab|portal|login|password)' THEN
    RETURN 'Computer Science';
  END IF;
  
  -- Mathematics related keywords  
  IF combined_text ~ '(math|mathematics|calculus|algebra|statistics|equation|formula|theorem|proof)' THEN
    RETURN 'Mathematics';
  END IF;
  
  -- Physics related keywords
  IF combined_text ~ '(physics|experiment|laboratory|equipment|measurement|theory)' THEN
    RETURN 'Physics';
  END IF;
  
  -- Chemistry related keywords
  IF combined_text ~ '(chemistry|chemical|reaction|compound|solution|lab|experiment)' THEN
    RETURN 'Chemistry';
  END IF;
  
  -- English/Literature related keywords
  IF combined_text ~ '(english|literature|essay|writing|grammar|reading|book|novel|poem)' THEN
    RETURN 'English';
  END IF;
  
  -- Business/Management related keywords
  IF combined_text ~ '(business|management|marketing|finance|accounting|economics|commerce)' THEN
    RETURN 'Business Administration';
  END IF;
  
  -- Academic general keywords (assign to Computer Science as default academic dept)
  IF combined_text ~ '(exam|grade|marks|professor|teacher|class|lecture|course|syllabus|assignment|test|academic)' THEN
    RETURN 'Computer Science';
  END IF;
  
  -- Hostel/Accommodation keywords (assign to Computer Science as they handle general issues)
  IF combined_text ~ '(hostel|room|bed|mess|food|canteen|accommodation|roommate|warden)' THEN
    RETURN 'Computer Science';
  END IF;
  
  -- Library keywords (assign to Computer Science)
  IF combined_text ~ '(library|book|journal|reading|study hall|librarian)' THEN
    RETURN 'Computer Science';
  END IF;
  
  -- Transport keywords (assign to Computer Science)
  IF combined_text ~ '(bus|transport|vehicle|parking|shuttle)' THEN
    RETURN 'Computer Science';
  END IF;
  
  -- Sports keywords (assign to Computer Science)
  IF combined_text ~ '(sports|gym|ground|playground|equipment|fitness)' THEN
    RETURN 'Computer Science';
  END IF;
  
  -- Medical keywords (assign to Computer Science)
  IF combined_text ~ '(health|medical|doctor|clinic|hospital|sick|medicine|first aid)' THEN
    RETURN 'Computer Science';
  END IF;
  
  -- Facilities/Maintenance keywords (assign to Computer Science)
  IF combined_text ~ '(maintenance|repair|broken|electricity|water|plumbing|ac|fan|light|furniture)' THEN
    RETURN 'Computer Science';
  END IF;
  
  -- Default to Computer Science (most common faculty department)
  RETURN 'Computer Science';
END;
$$;

-- STEP 3: Update existing complaints to use proper department mapping
UPDATE public.complaints 
SET department = CASE 
  WHEN department = 'Academic Affairs' THEN 'Computer Science'
  WHEN department = 'IT Services' THEN 'Computer Science'
  WHEN department = 'Hostel & Accommodation' THEN 'Computer Science'
  WHEN department = 'Library Services' THEN 'Computer Science'
  WHEN department = 'Transport' THEN 'Computer Science'
  WHEN department = 'Sports & Recreation' THEN 'Computer Science'
  WHEN department = 'Health Services' THEN 'Computer Science'
  WHEN department = 'Facilities & Maintenance' THEN 'Computer Science'
  WHEN department = 'General' THEN 'Computer Science'
  ELSE department
END
WHERE department IN ('Academic Affairs', 'IT Services', 'Hostel & Accommodation', 'Library Services', 'Transport', 'Sports & Recreation', 'Health Services', 'Facilities & Maintenance', 'General');

-- STEP 4: Ensure faculty users have the right departments
UPDATE public.profiles 
SET department = 'Computer Science'
WHERE user_id IN (
  SELECT ur.user_id 
  FROM public.user_roles ur 
  WHERE ur.role = 'faculty'
) AND (department IS NULL OR department = '');

-- STEP 5: Verify the fix
SELECT 'VERIFICATION AFTER FIX' as info,
       'Faculty departments:' as label1,
       STRING_AGG(DISTINCT p.department, ', ') as faculty_depts,
       'Complaint departments:' as label2,
       (SELECT STRING_AGG(DISTINCT department, ', ') FROM public.complaints) as complaint_depts,
       'Should match now!' as result
FROM public.profiles p
JOIN public.user_roles ur ON p.user_id = ur.user_id
WHERE ur.role = 'faculty' AND p.department IS NOT NULL;

-- STEP 6: Show complaints that faculty should now see
SELECT 'COMPLAINTS FACULTY CAN NOW SEE' as info,
       au.email as faculty_email,
       p.department as faculty_dept,
       COUNT(c.*) as visible_complaints
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
LEFT JOIN public.complaints c ON c.department = p.department
WHERE ur.role = 'faculty'
GROUP BY au.email, p.department
ORDER BY au.email;