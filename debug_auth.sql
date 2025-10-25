-- Debug Authentication Issues - CORRECTED
-- Run this in Supabase SQL Editor to diagnose auth problems

-- 1. Check all users in the system
SELECT 
  'AUTH USERS' as table_name,
  email, 
  id, 
  created_at,
  email_confirmed_at,
  last_sign_in_at
FROM auth.users
ORDER BY created_at DESC;

-- 2. Check all profiles (no role column here)
SELECT 
  'PROFILES' as table_name,
  p.user_id, 
  p.name, 
  p.department,
  au.email as auth_email
FROM public.profiles p
LEFT JOIN auth.users au ON p.user_id = au.id
ORDER BY p.name;

-- 3. Check all user roles (roles are in separate table)
SELECT 
  'USER ROLES' as table_name,
  ur.user_id,
  ur.role,
  p.name,
  au.email
FROM public.user_roles ur
LEFT JOIN public.profiles p ON ur.user_id = p.user_id
LEFT JOIN auth.users au ON ur.user_id = au.id
ORDER BY ur.role, p.name;

-- 4. Check if there are any admin users
SELECT 
  'ADMIN COUNT' as info,
  COUNT(*) as admin_count
FROM public.user_roles 
WHERE role = 'admin';

-- 4. Check role enum values
SELECT 
  'ROLE ENUM VALUES' as info,
  enumlabel as available_roles
FROM pg_enum 
WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'app_role');

-- 5. Check profiles table structure
SELECT 
  'PROFILES STRUCTURE' as info,
  column_name, 
  data_type, 
  is_nullable,
  column_default
FROM information_schema.columns 
WHERE table_name = 'profiles' AND table_schema = 'public'
ORDER BY ordinal_position;

-- 6. Check for orphaned profiles (profiles without auth users)
SELECT 
  'ORPHANED PROFILES' as info,
  p.user_id,
  p.email as profile_email,
  p.role
FROM public.profiles p
LEFT JOIN auth.users au ON p.user_id = au.id
WHERE au.id IS NULL;

-- 7. Check for auth users without profiles
SELECT 
  'USERS WITHOUT PROFILES' as info,
  au.id,
  au.email,
  au.created_at
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.user_id
WHERE p.user_id IS NULL;