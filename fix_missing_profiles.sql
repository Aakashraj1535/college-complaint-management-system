-- Fix Missing Profiles Issue
-- Run this to identify and fix users without profiles

-- STEP 1: Check users without profiles
SELECT 'USERS WITHOUT PROFILES' as info,
       au.id,
       au.email,
       au.created_at,
       au.raw_user_meta_data->>'name' as intended_name,
       au.raw_user_meta_data->>'role' as intended_role,
       au.raw_user_meta_data->>'department' as intended_department
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.user_id
WHERE p.user_id IS NULL
ORDER BY au.created_at DESC;

-- STEP 2: Check users with profiles but missing departments
SELECT 'PROFILES WITHOUT DEPARTMENTS' as info,
       au.email,
       p.name,
       p.department,
       ur.role,
       au.raw_user_meta_data->>'department' as intended_department
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
LEFT JOIN public.user_roles ur ON au.id = ur.user_id
WHERE p.department IS NULL
AND ur.role = 'faculty'
ORDER BY au.created_at DESC;

-- STEP 3: Create missing profiles from auth metadata
-- This will create profiles for users who don't have them
INSERT INTO public.profiles (user_id, name, department)
SELECT 
  au.id,
  COALESCE(au.raw_user_meta_data->>'name', 'User') as name,
  au.raw_user_meta_data->>'department' as department
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.user_id
WHERE p.user_id IS NULL
ON CONFLICT (user_id) DO NOTHING;

-- STEP 4: Update departments for faculty users who are missing them
UPDATE public.profiles 
SET department = COALESCE(
  (SELECT au.raw_user_meta_data->>'department' 
   FROM auth.users au 
   WHERE au.id = profiles.user_id),
  'General'  -- Default department if none specified
)
WHERE department IS NULL
AND user_id IN (
  SELECT ur.user_id 
  FROM public.user_roles ur 
  WHERE ur.role = 'faculty'
);

-- STEP 5: Verify fixes
SELECT 'VERIFICATION - ALL USERS WITH PROFILES' as info,
       au.email,
       p.name,
       p.department,
       ur.role,
       CASE 
         WHEN p.user_id IS NULL THEN '❌ Missing profile'
         WHEN ur.role = 'faculty' AND p.department IS NULL THEN '⚠️ Faculty without department'
         WHEN ur.role = 'faculty' AND p.department IS NOT NULL THEN '✅ Faculty with department'
         ELSE '✅ Profile exists'
       END as status
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.user_id
LEFT JOIN public.user_roles ur ON au.id = ur.user_id
ORDER BY au.created_at DESC;

-- STEP 6: Check trigger function is working
SELECT 'TRIGGER FUNCTION STATUS' as info,
       CASE 
         WHEN EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'handle_new_user') 
         THEN '✅ handle_new_user function exists'
         ELSE '❌ handle_new_user function missing - new signups will fail'
       END as function_status,
       CASE 
         WHEN EXISTS (
           SELECT 1 FROM information_schema.triggers 
           WHERE trigger_name = 'on_auth_user_created'
         ) THEN '✅ Trigger exists'
         ELSE '❌ Trigger missing - new signups will fail'
       END as trigger_status;