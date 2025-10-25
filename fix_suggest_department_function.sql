-- Fix suggest_department Function Parameter Error
-- Run this to properly update the function

-- STEP 1: Drop the existing function completely
DROP FUNCTION IF EXISTS public.suggest_department(TEXT, TEXT);

-- STEP 2: Create the new function with correct parameters
CREATE OR REPLACE FUNCTION public.suggest_department(complaint_title TEXT, complaint_description TEXT)
RETURNS TEXT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
AS $$
BEGIN
  -- Always return the faculty department so all new complaints go there
  -- This ensures faculty can see all student complaints
  RETURN COALESCE(
    (SELECT p.department 
     FROM public.profiles p 
     JOIN public.user_roles ur ON p.user_id = ur.user_id 
     WHERE ur.role = 'faculty' 
     AND p.department IS NOT NULL
     LIMIT 1),
    'Computer Science'  -- Default fallback
  );
END;
$$;

-- STEP 3: Grant permissions
GRANT EXECUTE ON FUNCTION public.suggest_department(TEXT, TEXT) TO authenticated;

-- STEP 4: Test the function
SELECT 'FUNCTION TEST' as info,
       public.suggest_department('Test complaint', 'This is a test') as suggested_department;

-- STEP 5: Verify function exists and works
SELECT 'FUNCTION VERIFICATION' as info,
       proname as function_name,
       prosrc as function_body
FROM pg_proc 
WHERE proname = 'suggest_department';