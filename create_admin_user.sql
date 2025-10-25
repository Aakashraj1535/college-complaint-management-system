-- Create Admin User Script
-- Run this in your Supabase SQL Editor to create an admin user

-- First, let's check if there are any existing users
SELECT email, id, created_at FROM auth.users;

-- Check existing profiles
SELECT user_id, name, role, email FROM public.profiles;

-- If you need to create an admin user, you'll need to:
-- 1. Sign up through the application first with admin credentials
-- 2. Then run this script to update their role

-- Example: Update a user to admin role (replace the email with your admin email)
-- UPDATE public.profiles 
-- SET role = 'admin'::app_role 
-- WHERE email = 'admin@example.com';

-- Or if you want to create a profile for an existing auth user:
-- INSERT INTO public.profiles (user_id, name, role, email)
-- SELECT 
--   id as user_id,
--   'Admin User' as name,
--   'admin'::app_role as role,
--   email
-- FROM auth.users 
-- WHERE email = 'your-admin-email@example.com'
-- ON CONFLICT (user_id) DO UPDATE SET role = 'admin'::app_role;

-- Check the app_role enum values
SELECT enumlabel FROM pg_enum WHERE enumtypid = (
  SELECT oid FROM pg_type WHERE typname = 'app_role'
);

-- Verify the profiles table structure
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'profiles' AND table_schema = 'public';