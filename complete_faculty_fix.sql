-- Complete Faculty Fix Script
-- This will diagnose and fix faculty dashboard issues

-- STEP 1: Diagnose the current state
SELECT '=== DIAGNOSIS ===' as step;

-- Check all users and their current roles
SELECT 'ALL USERS' as info,
       au.email,
       au.id,
       p.name,
       p.department,
       ur.role,
       CASE 
         WHEN ur.role IS NULL THEN '❌ No role assigned'
         WHEN ur.role = 'faculty' AND p.department IS NULL THEN '⚠️ Faculty without department'
         WHEN ur.role = 'faculty' AND p.department IS NOT NULL THEN '✅ Faculty setup complete'
         ELSE '✅ Other role setup'
       END as status
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.user_id
LEFT JOIN public.user_roles ur ON au.id = ur.user_id
ORDER BY au.created_at DESC;

-- STEP 2: Identify faculty users without proper setup
SELECT 'FACULTY ISSUES' as info,
       au.email,
       CASE 
         WHEN ur.role IS NULL THEN 'Missing role - needs faculty role added'
         WHEN ur.role != 'faculty' THEN 'Wrong role - has ' || ur.role || ' instead of faculty'
         WHEN p.department IS NULL THEN 'Missing department - needs department set'
         ELSE 'Setup looks good'
       END as issue
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.user_id
LEFT JOIN public.user_roles ur ON au.id = ur.user_id
WHERE au.email LIKE '%faculty%' OR ur.role = 'faculty' OR au.email IN (
  -- Add specific faculty emails here if needed
  'faculty@test.com', 'faculty@example.com'
);

-- STEP 3: Fix faculty role (uncomment and modify email)
SELECT '=== FIXES ===' as step;

-- Fix 1: Add faculty role to user
-- REPLACE 'faculty@test.com' with actual faculty email
-- INSERT INTO public.user_roles (user_id, role)
-- SELECT au.id, 'faculty'
-- FROM auth.users au
-- WHERE au.email = 'faculty@test.com'
-- AND NOT EXISTS (
--   SELECT 1 FROM public.user_roles ur 
--   WHERE ur.user_id = au.id
-- );

-- Fix 2: Set department for faculty user
-- REPLACE 'faculty@test.com' and 'Computer Science' with actual values
-- UPDATE public.profiles 
-- SET department = 'Computer Science'
-- WHERE user_id = (
--   SELECT id FROM auth.users WHERE email = 'faculty@test.com'
-- );

-- STEP 4: Verify fixes
SELECT 'VERIFICATION' as step;

-- Check faculty users are properly set up
SELECT 'FACULTY VERIFICATION' as info,
       au.email,
       p.name,
       p.department,
       ur.role,
       CASE 
         WHEN ur.role = 'faculty' AND p.department IS NOT NULL THEN '✅ Ready for Faculty Dashboard'
         ELSE '❌ Still needs setup'
       END as dashboard_ready
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
WHERE ur.role = 'faculty';

-- STEP 5: Test data - check if there are complaints for faculty departments
SELECT 'COMPLAINT DATA' as info,
       department,
       COUNT(*) as complaint_count,
       'Faculty will see these complaints' as note
FROM public.complaints 
WHERE department IN (
  SELECT DISTINCT department 
  FROM public.profiles p
  JOIN public.user_roles ur ON p.user_id = ur.user_id
  WHERE ur.role = 'faculty' AND p.department IS NOT NULL
)
GROUP BY department;

-- STEP 6: Instructions for manual testing
SELECT 'MANUAL TEST INSTRUCTIONS' as info,
       'After running fixes above:' as step1,
       '1. Sign in as faculty user' as step2,
       '2. Should redirect to /faculty automatically' as step3,
       '3. Should see Faculty Dashboard with department name' as step4,
       '4. Should see complaints for that department' as step5,
       'If not working, check browser console for errors' as step6;