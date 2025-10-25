-- Fix Admin Setup - Correct Database Schema
-- The roles are stored in user_roles table, not profiles table

-- 1. First, check the current database structure
SELECT 'PROFILES TABLE' as info, user_id, name, department, created_at 
FROM public.profiles 
ORDER BY created_at DESC;

SELECT 'USER ROLES TABLE' as info, user_id, role 
FROM public.user_roles 
ORDER BY role;

SELECT 'AUTH USERS' as info, id, email, created_at 
FROM auth.users 
ORDER BY created_at DESC;

-- 2. Check if there are any admin users
SELECT 
  'CURRENT ADMINS' as info,
  p.name,
  p.user_id,
  au.email,
  ur.role
FROM public.profiles p
JOIN auth.users au ON p.user_id = au.id
JOIN public.user_roles ur ON p.user_id = ur.user_id
WHERE ur.role = 'admin';

-- 3. Create an admin user (if you already signed up)
-- Replace 'your-email@example.com' with the email you used to sign up

-- Example: Make an existing user an admin
-- INSERT INTO public.user_roles (user_id, role)
-- SELECT au.id, 'admin'::app_role
-- FROM auth.users au
-- WHERE au.email = 'your-email@example.com'
-- AND NOT EXISTS (
--   SELECT 1 FROM public.user_roles ur 
--   WHERE ur.user_id = au.id AND ur.role = 'admin'
-- );

-- 4. Or create a complete admin user if they don't exist
-- (This assumes you've already signed up through the app)

-- Step A: Insert into user_roles to make them admin
-- INSERT INTO public.user_roles (user_id, role)
-- SELECT au.id, 'admin'::app_role
-- FROM auth.users au
-- WHERE au.email = 'admin@test.com'
-- AND NOT EXISTS (
--   SELECT 1 FROM public.user_roles ur 
--   WHERE ur.user_id = au.id AND ur.role = 'admin'
-- );

-- Step B: Ensure they have a profile (usually created automatically)
-- INSERT INTO public.profiles (user_id, name, department)
-- SELECT au.id, 'Admin User', 'Administration'
-- FROM auth.users au
-- WHERE au.email = 'admin@test.com'
-- AND NOT EXISTS (
--   SELECT 1 FROM public.profiles p WHERE p.user_id = au.id
-- );

-- 5. Verify admin creation
SELECT 
  'VERIFICATION' as info,
  au.email,
  p.name,
  ur.role,
  p.department
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
WHERE ur.role = 'admin';

-- 6. Check available roles
SELECT 'AVAILABLE ROLES' as info, enumlabel as role_name
FROM pg_enum 
WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'app_role');