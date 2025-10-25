-- Simple Admin Creation Script
-- Run this AFTER you've signed up through the app

-- STEP 1: Replace 'admin@test.com' with the email you used to sign up
-- STEP 2: Run this entire script in Supabase SQL Editor

-- Check if user exists first
SELECT 'USER CHECK' as step, email, id 
FROM auth.users 
WHERE email = 'admin@test.com';

-- Check if user already has admin role
SELECT 'EXISTING ADMIN CHECK' as step, COUNT(*) as admin_count
FROM public.user_roles ur
JOIN auth.users au ON ur.user_id = au.id
WHERE au.email = 'admin@test.com' AND ur.role = 'admin';

-- Add admin role to the user (only if they don't already have it)
INSERT INTO public.user_roles (user_id, role)
SELECT au.id, 'admin'::app_role
FROM auth.users au
WHERE au.email = 'admin@test.com'
AND NOT EXISTS (
  SELECT 1 FROM public.user_roles ur 
  WHERE ur.user_id = au.id AND ur.role = 'admin'
);

-- Verify admin was created
SELECT 
  'ADMIN CREATED' as step,
  au.email,
  p.name,
  ur.role,
  'SUCCESS' as status
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
WHERE au.email = 'admin@test.com' AND ur.role = 'admin';

-- If no result above, check what went wrong
SELECT 
  'TROUBLESHOOT' as step,
  CASE 
    WHEN au.id IS NULL THEN 'User does not exist - sign up first'
    WHEN p.user_id IS NULL THEN 'Profile missing - contact support'
    WHEN ur.user_id IS NULL THEN 'Role not added - check the INSERT statement'
    ELSE 'Unknown issue'
  END as issue
FROM auth.users au
FULL OUTER JOIN public.profiles p ON au.id = p.user_id
FULL OUTER JOIN public.user_roles ur ON au.id = ur.user_id AND ur.role = 'admin'
WHERE au.email = 'admin@test.com' OR p.user_id IS NOT NULL OR ur.user_id IS NOT NULL;