-- Fix Faculty Role Issue
-- Run this to check and fix faculty user roles

-- STEP 1: Check current users and their roles
SELECT 'CURRENT USERS AND ROLES' as info,
       au.email,
       au.id as user_id,
       p.name,
       p.department,
       ur.role
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.user_id
LEFT JOIN public.user_roles ur ON au.id = ur.user_id
ORDER BY au.created_at DESC;

-- STEP 2: Check if there are users without roles
SELECT 'USERS WITHOUT ROLES' as info,
       au.email,
       au.id,
       p.name,
       p.department
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
LEFT JOIN public.user_roles ur ON au.id = ur.user_id
WHERE ur.user_id IS NULL;

-- STEP 3: Add faculty role to a specific user
-- Replace 'faculty@test.com' with the actual faculty email
-- INSERT INTO public.user_roles (user_id, role)
-- SELECT au.id, 'faculty'
-- FROM auth.users au
-- WHERE au.email = 'faculty@test.com'
-- AND au.id NOT IN (SELECT user_id FROM public.user_roles WHERE role = 'faculty');

-- STEP 4: Verify faculty role was added
SELECT 'FACULTY USERS' as info,
       au.email,
       p.name,
       p.department,
       ur.role
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
WHERE ur.role = 'faculty';

-- STEP 5: Check available roles
SELECT 'AVAILABLE ROLES' as info, 
       enumlabel as role_name
FROM pg_enum 
WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'app_role');

-- STEP 6: Quick fix - if you know the email of the faculty user
-- Uncomment and modify the email below:

-- INSERT INTO public.user_roles (user_id, role)
-- SELECT au.id, 'faculty'
-- FROM auth.users au
-- WHERE au.email = 'REPLACE_WITH_FACULTY_EMAIL@example.com'
-- AND NOT EXISTS (
--   SELECT 1 FROM public.user_roles ur 
--   WHERE ur.user_id = au.id AND ur.role = 'faculty'
-- );