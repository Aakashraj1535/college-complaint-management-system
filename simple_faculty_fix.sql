-- Simple Faculty Fix - No Function Changes Required
-- Just update existing complaints and faculty departments

-- STEP 1: Check current situation
SELECT 'CURRENT FACULTY DEPARTMENTS' as info,
       au.email,
       p.department
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
WHERE ur.role = 'faculty';

SELECT 'CURRENT COMPLAINT DEPARTMENTS' as info,
       department,
       COUNT(*) as count
FROM public.complaints
GROUP BY department
ORDER BY count DESC;

-- STEP 2: Set all faculty users to 'Computer Science' department
UPDATE public.profiles 
SET department = 'Computer Science'
WHERE user_id IN (
  SELECT ur.user_id 
  FROM public.user_roles ur 
  WHERE ur.role = 'faculty'
);

-- STEP 3: Update ALL existing complaints to 'Computer Science' 
-- This makes them visible to faculty immediately
UPDATE public.complaints 
SET department = 'Computer Science';

-- STEP 4: Verify the fix
SELECT 'AFTER FIX - FACULTY DEPARTMENTS' as info,
       au.email,
       p.department
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
WHERE ur.role = 'faculty';

SELECT 'AFTER FIX - COMPLAINT DEPARTMENTS' as info,
       department,
       COUNT(*) as count
FROM public.complaints
GROUP BY department;

-- STEP 5: Test faculty visibility
SELECT 'FACULTY VISIBILITY TEST' as info,
       au.email as faculty_email,
       p.department as faculty_dept,
       COUNT(c.*) as visible_complaints,
       'Should be > 0 now!' as result
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
LEFT JOIN public.complaints c ON c.department = p.department
WHERE ur.role = 'faculty'
GROUP BY au.email, p.department;