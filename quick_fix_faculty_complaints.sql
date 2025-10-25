-- Quick Fix: Map All Complaints to Faculty Department
-- This ensures faculty can immediately see student complaints

-- STEP 1: Find the faculty user's department
-- Replace 'faculty@test.com' with actual faculty email
SELECT 'FACULTY DEPARTMENT' as info,
       au.email,
       p.department
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
WHERE au.email = 'faculty@gmail.com';  -- CHANGE THIS EMAIL

-- STEP 2: Update all existing complaints to faculty's department
-- This makes all complaints visible to faculty immediately
UPDATE public.complaints 
SET department = (
  SELECT p.department 
  FROM public.profiles p 
  JOIN auth.users au ON p.user_id = au.id 
  WHERE au.email = 'faculty@gmail.com'  -- CHANGE THIS EMAIL
)
WHERE department != (
  SELECT p.department 
  FROM public.profiles p 
  JOIN auth.users au ON p.user_id = au.id 
  WHERE au.email = 'faculty@gamil.com'  -- CHANGE THIS EMAIL
);

-- STEP 3: Update suggest_department function to always return faculty department
CREATE OR REPLACE FUNCTION public.suggest_department(complaint_title TEXT, complaint_description TEXT)
RETURNS TEXT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
AS $$
BEGIN
  -- Always return the faculty department so all new complaints go there
  RETURN (
    SELECT p.department 
    FROM public.profiles p 
    JOIN public.user_roles ur ON p.user_id = ur.user_id 
    WHERE ur.role = 'faculty' 
    LIMIT 1
  );
END;
$$;

-- STEP 4: Verify all complaints now go to faculty department
SELECT 'VERIFICATION' as info,
       department,
       COUNT(*) as complaint_count
FROM public.complaints
GROUP BY department
ORDER BY complaint_count DESC;

-- STEP 5: Test that faculty can see complaints
SELECT 'FACULTY VISIBILITY TEST' as info,
       au.email as faculty_email,
       p.department as faculty_dept,
       COUNT(c.*) as visible_complaints,
       'Faculty should see all complaints now' as result
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
LEFT JOIN public.complaints c ON c.department = p.department
WHERE ur.role = 'faculty'
GROUP BY au.emai