-- Create All User Roles After Signup
-- Run this AFTER you've signed up users through the app

-- STEP 1: Check what users exist
SELECT 'EXISTING USERS' as info,
       email, 
       id, 
       created_at
FROM auth.users 
ORDER BY created_at DESC;

-- STEP 2: Check current roles
SELECT 'CURRENT ROLES' as info,
       au.email,
       ur.role
FROM auth.users au
LEFT JOIN public.user_roles ur ON au.id = ur.user_id
ORDER BY au.email;

-- STEP 3: Add admin role
-- Replace 'admin@test.com' with your actual admin email
INSERT INTO public.user_roles (user_id, role)
SELECT au.id, 'admin'
FROM auth.users au
WHERE au.email = 'admin@test.com'
AND NOT EXISTS (
  SELECT 1 FROM public.user_roles ur 
  WHERE ur.user_id = au.id AND ur.role = 'admin'
);

-- STEP 4: Add faculty role
-- Replace 'faculty@test.com' with your actual faculty email
INSERT INTO public.user_roles (user_id, role)
SELECT au.id, 'faculty'
FROM auth.users au
WHERE au.email = 'faculty@test.com'
AND NOT EXISTS (
  SELECT 1 FROM public.user_roles ur 
  WHERE ur.user_id = au.id AND ur.role = 'faculty'
);

-- STEP 5: Set department for faculty (required for faculty dashboard)
UPDATE public.profiles 
SET department = 'Computer Science'  -- Change to actual department
WHERE user_id = (
  SELECT id FROM auth.users WHERE email = 'faculty@test.com'
);

-- STEP 6: Add student role (if needed)
-- Replace 'student@test.com' with your actual student email
INSERT INTO public.user_roles (user_id, role)
SELECT au.id, 'student'
FROM auth.users au
WHERE au.email = 'student@test.com'
AND NOT EXISTS (
  SELECT 1 FROM public.user_roles ur 
  WHERE ur.user_id = au.id AND ur.role = 'student'
);

-- STEP 7: Verify all roles are set correctly
SELECT 'FINAL VERIFICATION' as info,
       au.email,
       p.name,
       p.department,
       ur.role,
       CASE 
         WHEN ur.role = 'admin' THEN '✅ Can access Admin Dashboard'
         WHEN ur.role = 'faculty' AND p.department IS NOT NULL THEN '✅ Can access Faculty Dashboard'
         WHEN ur.role = 'student' THEN '✅ Can access Student Dashboard'
         ELSE '❌ Setup incomplete'
       END as dashboard_access
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
LEFT JOIN public.user_roles ur ON au.id = ur.user_id
ORDER BY ur.role, au.email;