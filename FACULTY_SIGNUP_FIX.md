# Faculty Signup Redirect Fix

## The Problem
When users sign up as faculty, they're being redirected to the student dashboard instead of the faculty dashboard.

## Root Causes
1. **Database constraint error**: `ON CONFLICT` specification doesn't match the actual constraint
2. **Fallback to student role**: When role creation fails, the code defaults to 'student'
3. **Missing role from metadata**: The intended role from signup isn't being preserved

## What I Fixed

### 1. AuthContext Role Creation Logic
- **Before**: Used incorrect `onConflict: 'user_id'` and defaulted to 'student'
- **After**: Gets intended role from user metadata and creates the correct role

### 2. Better Error Handling
- **Before**: Any error → default to 'student' role
- **After**: Preserves intended role from signup metadata

### 3. Improved Role Detection
- **Before**: Only looked in database for existing role
- **After**: Checks user metadata if database role is missing

## How to Test the Fix

### Step 1: Check Database Setup
Run `fix_user_roles_constraint.sql` to verify:
- Unique constraint exists
- Trigger function exists
- Recent signups worked correctly

### Step 2: Test Faculty Signup
1. Go to registration page
2. Sign up with:
   - Email: `faculty@test.com`
   - Password: `password123`
   - Role: **Faculty** (important!)
   - Department: `Computer Science`
3. Should redirect to Faculty Dashboard

### Step 3: Verify Role Assignment
Check in Supabase SQL Editor:
```sql
SELECT 
  au.email,
  ur.role,
  p.department,
  au.raw_user_meta_data->>'role' as intended_role
FROM auth.users au
JOIN public.user_roles ur ON au.id = ur.user_id
JOIN public.profiles p ON au.id = p.user_id
WHERE au.email = 'faculty@test.com';
```

## Expected Results

### ✅ Correct Behavior:
1. **Faculty signup** → Creates user with 'faculty' role
2. **Login** → Redirects to `/faculty` 
3. **Faculty Dashboard** → Shows department complaints

### ❌ Previous Behavior:
1. **Faculty signup** → Role creation failed, defaulted to 'student'
2. **Login** → Redirected to `/student`
3. **Student Dashboard** → Wrong dashboard shown

## Troubleshooting

### If still redirecting to student dashboard:
1. **Check browser console** for role-related errors
2. **Verify database** - run the constraint check script
3. **Clear browser cache** and try fresh signup
4. **Check user metadata** in Supabase auth users table

### If signup fails completely:
1. **Check trigger function** exists and is working
2. **Verify unique constraint** on user_roles table
3. **Check RLS policies** aren't blocking role creation

### Manual Fix for Existing Users:
If you have faculty users with wrong roles:
```sql
-- Fix existing faculty user
UPDATE public.user_roles 
SET role = 'faculty'
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'faculty@test.com');

-- Ensure department is set
UPDATE public.profiles 
SET department = 'Computer Science'
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'faculty@test.com');
```

## Files Modified:
- `src/contexts/AuthContext.tsx` - Fixed role creation logic
- `fix_user_roles_constraint.sql` - Database verification script

The fix ensures that the intended role from signup is preserved and used correctly, preventing the default fallback to 'student' role!