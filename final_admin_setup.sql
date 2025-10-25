-- Final Admin Setup Script - Based on Actual Database Schema
-- Run this AFTER you've signed up through the app

-- STEP 1: Replace 'admin@test.com' with the email you used to sign up
-- STEP 2: Run this entire script in Supabase SQL Editor

-- Check current database state
SELECT 'AUTH USERS' as table_name, email, id, created_at 
FROM auth.users 
ORDER BY created_at DESC;

SELECT 'PROFILES' as table_name, user_id, name, email, department 
FROM public.profiles 
ORDER BY created_at DESC;

SELECT 'USER ROLES' as table_name, user_id, role 
FROM public.user_roles;

-- Check if the user you want to make admin exists
SELECT 'TARGET USER CHECK' as step, 
       au.email, 
       au.id as auth_id,
       p.user_id as profile_id,
       p.name,
       ur.role as current_role
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.user_id
LEFT JOIN public.user_roles ur ON au.id = ur.user_id
WHERE au.email = 'admin@test.com';  -- CHANGE THIS EMAIL

-- Add admin role (simple INSERT without ON CONFLICT)
-- This will fail if the role already exists, which is fine
INSERT INTO public.user_roles (user_id, role)
SELECT au.id, 'admin'
FROM auth.users au
WHERE au.email = 'admin@test.com'  -- CHANGE THIS EMAIL
AND au.id NOT IN (
  SELECT user_id FROM public.user_roles WHERE role = 'admin'
);

-- Verify admin was created successfully
SELECT 'ADMIN VERIFICATION' as step,
       au.email,
       p.name,
       ur.role,
       'SUCCESS - You can now login as admin' as status
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
WHERE au.email = 'admin@test.com'  -- CHANGE THIS EMAIL
AND ur.role = 'admin';

-- Show all current admins
SELECT 'ALL ADMINS' as step,
       au.email,
       p.name,
       ur.role
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
WHERE ur.role = 'admin';