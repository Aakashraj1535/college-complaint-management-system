-- Fix User Roles Table Constraint and Trigger Issues
-- Run this to ensure proper role assignment during signup

-- STEP 1: Check current table structure
SELECT 'USER_ROLES TABLE STRUCTURE' as info,
       column_name, 
       data_type, 
       is_nullable
FROM information_schema.columns 
WHERE table_name = 'user_roles' AND table_schema = 'public'
ORDER BY ordinal_position;

-- STEP 2: Check existing constraints
SELECT 'EXISTING CONSTRAINTS' as info,
       constraint_name,
       constraint_type
FROM information_schema.table_constraints 
WHERE table_name = 'user_roles' AND table_schema = 'public';

-- STEP 3: Check if unique constraint exists
SELECT 'UNIQUE CONSTRAINT CHECK' as info,
       CASE 
         WHEN EXISTS (
           SELECT 1 FROM information_schema.table_constraints 
           WHERE table_name = 'user_roles' 
           AND constraint_type = 'UNIQUE'
           AND constraint_name LIKE '%user_id%role%'
         ) THEN '✅ Unique constraint exists'
         ELSE '❌ Unique constraint missing'
       END as constraint_status;

-- STEP 4: Add unique constraint if missing (uncomment if needed)
-- ALTER TABLE public.user_roles 
-- ADD CONSTRAINT user_roles_user_id_role_key UNIQUE (user_id, role);

-- STEP 5: Check if trigger function exists
SELECT 'TRIGGER FUNCTION CHECK' as info,
       CASE 
         WHEN EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'handle_new_user') 
         THEN '✅ handle_new_user function exists'
         ELSE '❌ handle_new_user function missing'
       END as function_status;

-- STEP 6: Check if trigger exists
SELECT 'TRIGGER CHECK' as info,
       CASE 
         WHEN EXISTS (
           SELECT 1 FROM information_schema.triggers 
           WHERE trigger_name = 'on_auth_user_created'
         ) THEN '✅ Trigger exists'
         ELSE '❌ Trigger missing'
       END as trigger_status;

-- STEP 7: Recreate trigger function if needed (uncomment if missing)
-- CREATE OR REPLACE FUNCTION public.handle_new_user()
-- RETURNS TRIGGER
-- LANGUAGE plpgsql
-- SECURITY DEFINER
-- SET search_path = public
-- AS $$
-- BEGIN
--   -- Insert profile
--   INSERT INTO public.profiles (user_id, name, department)
--   VALUES (
--     NEW.id,
--     NEW.raw_user_meta_data->>'name',
--     NEW.raw_user_meta_data->>'department'
--   );
--   
--   -- Insert role
--   INSERT INTO public.user_roles (user_id, role)
--   VALUES (
--     NEW.id,
--     (NEW.raw_user_meta_data->>'role')::app_role
--   );
--   
--   RETURN NEW;
-- END;
-- $$;

-- STEP 8: Recreate trigger if needed (uncomment if missing)
-- DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
-- CREATE TRIGGER on_auth_user_created
--   AFTER INSERT ON auth.users
--   FOR EACH ROW
--   EXECUTE FUNCTION public.handle_new_user();

-- STEP 9: Test the setup by checking recent users
SELECT 'RECENT USERS AND ROLES' as info,
       au.email,
       au.created_at,
       p.name,
       p.department,
       ur.role,
       au.raw_user_meta_data->>'role' as intended_role
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.user_id
LEFT JOIN public.user_roles ur ON au.id = ur.user_id
WHERE au.created_at > NOW() - INTERVAL '1 day'
ORDER BY au.created_at DESC;