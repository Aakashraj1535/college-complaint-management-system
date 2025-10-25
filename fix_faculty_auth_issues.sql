-- Fix Faculty Authentication Issues
-- Run this to diagnose and fix faculty login problems

-- STEP 1: Check the specific faculty user having issues
-- Replace 'faculty@test.com' with the actual faculty email
SELECT 'FACULTY USER DIAGNOSIS' as info,
       au.email,
       au.id,
       au.created_at,
       au.raw_user_meta_data->>'name' as signup_name,
       au.raw_user_meta_data->>'role' as signup_role,
       au.raw_user_meta_data->>'department' as signup_department,
       p.name as profile_name,
       p.department as profile_department,
       ur.role as current_role,
       CASE 
         WHEN p.user_id IS NULL THEN '❌ Missing profile'
         WHEN ur.user_id IS NULL THEN '❌ Missing role'
         WHEN ur.role != 'faculty' THEN '⚠️ Wrong role: ' || ur.role
         WHEN p.department IS NULL THEN '⚠️ Missing department'
         ELSE '✅ Setup complete'
       END as status
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.user_id
LEFT JOIN public.user_roles ur ON au.id = ur.user_id
WHERE au.email = 'faculty@test.com'  -- CHANGE THIS EMAIL
ORDER BY au.created_at DESC;

-- STEP 2: Fix missing profile (if needed)
INSERT INTO public.profiles (user_id, name, department)
SELECT 
  au.id,
  COALESCE(au.raw_user_meta_data->>'name', 'Faculty User') as name,
  COALESCE(au.raw_user_meta_data->>'department', 'General') as department
FROM auth.users au
WHERE au.email = 'faculty@test.com'  -- CHANGE THIS EMAIL
AND NOT EXISTS (
  SELECT 1 FROM public.profiles p WHERE p.user_id = au.id
);

-- STEP 3: Fix missing or wrong role (if needed)
-- First remove any existing roles for this user
DELETE FROM public.user_roles 
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'faculty@test.com');

-- Then add the correct faculty role
INSERT INTO public.user_roles (user_id, role)
SELECT au.id, 'faculty'
FROM auth.users au
WHERE au.email = 'faculty@test.com';  -- CHANGE THIS EMAIL

-- STEP 4: Ensure department is set for faculty
UPDATE public.profiles 
SET department = COALESCE(
  department,
  (SELECT au.raw_user_meta_data->>'department' 
   FROM auth.users au 
   WHERE au.id = profiles.user_id),
  'Computer Science'  -- Default department
)
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'faculty@test.com')
AND (department IS NULL OR department = '');

-- STEP 5: Verify the fix
SELECT 'VERIFICATION AFTER FIX' as info,
       au.email,
       p.name,
       p.department,
       ur.role,
       'Faculty should now be able to login' as note
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
WHERE au.email = 'faculty@test.com'  -- CHANGE THIS EMAIL
AND ur.role = 'faculty';

-- STEP 6: Check for any constraint issues
SELECT 'CONSTRAINT CHECK' as info,
       constraint_name,
       constraint_type
FROM information_schema.table_constraints 
WHERE table_name = 'user_roles' 
AND table_schema = 'public'
AND constraint_type = 'UNIQUE';

-- STEP 7: Test query that faculty dashboard will run
SELECT 'FACULTY DASHBOARD TEST QUERY' as info,
       COUNT(*) as complaint_count,
       p.department
FROM public.profiles p
LEFT JOIN public.complaints c ON c.department = p.department
WHERE p.user_id = (SELECT id FROM auth.users WHERE email = 'faculty@test.com')
GROUP BY p.department;