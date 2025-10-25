# Faculty Profile Missing Error Fix

## The Problem
Faculty users are getting this error:
```
Cannot coerce the result to a single JSON object
The result contains 0 rows
```

This means the faculty user doesn't have a profile record in the `profiles` table.

## Root Cause
When users sign up, the trigger function should automatically create:
1. **Profile record** in `profiles` table
2. **Role record** in `user_roles` table

But sometimes the profile creation fails or is missing.

## What I Fixed

### 1. Frontend Error Handling
- **Before**: Used `.single()` which crashes if no profile exists
- **After**: Uses `.maybeSingle()` to handle missing profiles gracefully
- **Added**: Automatic profile creation if missing
- **Added**: Better error messages for different scenarios

### 2. Profile Auto-Creation
- **Added**: Creates profile from user metadata if missing
- **Added**: Uses name and department from signup data
- **Added**: Fallback values if metadata is missing

### 3. Better User Experience
- **Added**: Setup warning when department is missing
- **Added**: Clear error messages for different issues
- **Added**: Retry functionality for failed requests

## How to Fix Existing Users

### Step 1: Run Database Fix
Use `fix_missing_profiles.sql` in Supabase SQL Editor:
- Creates missing profiles for all users
- Updates departments for faculty users
- Verifies trigger function is working

### Step 2: Test Faculty Login
1. **Login as faculty user**
2. **Should now work** without the profile error
3. **If no department**: Shows setup warning
4. **If department exists**: Shows Faculty Dashboard

### Step 3: Set Department (if needed)
If faculty user has no department:
```sql
-- Replace with actual faculty email and department
UPDATE public.profiles 
SET department = 'Computer Science'
WHERE user_id = (
  SELECT id FROM auth.users WHERE email = 'faculty@test.com'
);
```

## Expected Results

### ✅ Fixed Behavior:
1. **Faculty login** → No more profile errors
2. **Missing profile** → Auto-created from signup data
3. **No department** → Shows setup warning
4. **Has department** → Shows Faculty Dashboard with complaints

### ❌ Previous Behavior:
1. **Faculty login** → "Cannot coerce to single JSON object" error
2. **Missing profile** → Complete failure
3. **No error handling** → Confusing error messages

## Troubleshooting

### If still getting profile errors:
1. **Run the database fix script**
2. **Check browser console** for detailed errors
3. **Verify user exists** in auth.users table
4. **Check trigger function** is working for new signups

### If profile exists but no department:
1. **Shows setup warning** (this is correct behavior)
2. **Contact admin** to set department
3. **Or run SQL** to set department manually

### If auto-creation fails:
1. **Check user metadata** in auth.users table
2. **Verify RLS policies** allow profile creation
3. **Check browser console** for creation errors

## Database Verification

### Check if user has profile:
```sql
SELECT 
  au.email,
  p.name,
  p.department,
  ur.role
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.user_id
LEFT JOIN public.user_roles ur ON au.id = ur.user_id
WHERE au.email = 'faculty@test.com';
```

### Check user metadata:
```sql
SELECT 
  email,
  raw_user_meta_data->>'name' as intended_name,
  raw_user_meta_data->>'role' as intended_role,
  raw_user_meta_data->>'department' as intended_department
FROM auth.users 
WHERE email = 'faculty@test.com';
```

## Files Modified:
- `src/pages/FacultyDashboard.tsx` - Fixed profile handling and error states
- `fix_missing_profiles.sql` - Database script to fix missing profiles

The Faculty Dashboard should now handle missing profiles gracefully and provide clear guidance for setup!