# Step-by-Step Fix for Complaint Submission Error

## The Error You're Getting:
```
ERROR: 42P13: cannot change name of input parameter "p_title"
HINT: Use DROP FUNCTION suggest_department(text,text) first.
```

## Quick Fix (Recommended):

### Step 1: Use the Simple Database Fix
Instead of the complex migration, use the simple one:

1. Go to your Supabase dashboard: https://supabase.com/dashboard
2. Navigate to your project: `jmhzntjewubiikflkumy`
3. Go to **SQL Editor**
4. Copy and paste the contents of `fix_database_schema_simple.sql`
5. Click **Run**

This will only add the missing columns without touching the existing function.

### Step 2: Test the Application
1. Open your Student Dashboard
2. Click the **"Test Database"** button
3. Try submitting a complaint

## If You Still Get Function Errors:

### Alternative Step 1: Drop and Recreate Function
If the simple fix doesn't work, run this in SQL Editor:

```sql
-- Drop the existing function completely
DROP FUNCTION IF EXISTS public.suggest_department;

-- Add missing columns first
ALTER TABLE public.complaints 
ADD COLUMN IF NOT EXISTS category TEXT,
ADD COLUMN IF NOT EXISTS priority TEXT DEFAULT 'medium',
ADD COLUMN IF NOT EXISTS is_anonymous BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS attachments TEXT[];

-- Recreate the function
CREATE FUNCTION public.suggest_department(complaint_title TEXT, complaint_description TEXT)
RETURNS TEXT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
AS $$
DECLARE
  combined_text TEXT;
BEGIN
  combined_text := LOWER(complaint_title || ' ' || complaint_description);
  
  IF combined_text ~ '(exam|grade|marks|professor|teacher|class|lecture|course|syllabus|assignment|test)' THEN
    RETURN 'Academic Affairs';
  END IF;
  
  IF combined_text ~ '(hostel|room|bed|mess|food|canteen|accommodation|roommate|warden)' THEN
    RETURN 'Hostel & Accommodation';
  END IF;
  
  IF combined_text ~ '(wifi|internet|computer|lab|software|network|portal|website|system|login|password)' THEN
    RETURN 'IT Services';
  END IF;
  
  RETURN 'General';
END;
$$;

GRANT EXECUTE ON FUNCTION public.suggest_department(TEXT, TEXT) TO authenticated;
```

## What This Fixes:
- ✅ Adds missing database columns (`category`, `priority`, `is_anonymous`, `attachments`)
- ✅ Ensures the `suggest_department` function works properly
- ✅ Allows complaint submission to work without errors

## Verification:
After running the SQL, you should be able to:
1. Submit complaints without 400/404 errors
2. See the "Test Database" button show success
3. Use all features of the complaint system

The frontend code has already been updated to handle these scenarios gracefully!