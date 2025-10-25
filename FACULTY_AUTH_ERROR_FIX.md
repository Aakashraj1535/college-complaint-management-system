# Faculty Authentication Error Fix

## The Problem
Faculty users are getting these errors when logging in:
1. **400 Bad Request** - Server error during role creation
2. **ensureUserRole RPC error** - AuthContext failing to create/fetch roles
3. **Faculty Dashboard not loading** - Authentication issues preventing access

## Root Causes
1. **Database constraint errors**: `upsert` with wrong `onConflict` specification
2. **Missing user roles**: Faculty user doesn't have proper role in database
3. **Missing profiles**: Faculty user profile not created during signup
4. **Wrong role assignment**: User has 'student' role instead of 'faculty'

## What I Fixed

### 1. AuthContext Role Creation
- **Before**: Used problematic `upsert` with `onConflict: 'user_id'`
- **After**: Proper role checking and creation using user metadata
- **Added**: Fallback to intended role from signup data
- **Added**: Better error handling for database failures

### 2. Faculty Dashboard Profile Handling
- **Before**: Crashed when profile missing
- **After**: Auto-creates profile from user metadata
- **Added**: Graceful handling of missing departments
- **Added**: Clear setup instructions for users

### 3. Database Constraint Issues
- **Fixed**: Removed problematic `onConflict` usage
- **Added**: Proper role existence checking
- **Added**: Safe insertion methods

## How to Fix Faculty Login Issues

### Step 1: Fix Database Issues
Run `fix_faculty_auth_issues.sql` in Supabase SQL Editor:
1. **Replace email**: Change `'faculty@test.com'` to actual faculty email
2. **Run script**: Fixes profile, role, and department issues
3. **Verify**: Check that faculty user has correct setup

### Step 2: Test Faculty Login
1. **Clear browser cache** and cookies
2. **Login as faculty user**
3. **Should redirect to Faculty Dashboard**
4. **Check browser console** for any remaining errors

### Step 3: Verify Setup
Check in Supabase SQL Editor:
```sql
-- Replace with actual faculty email
SELECT 
  au.email,
  p.name,
  p.department,
  ur.role,
  'Should show faculty role and department' as note
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
WHERE au.email = 'your-faculty-email@example.com';
```

## Expected Results After Fix

### ✅ Successful Faculty Login:
1. **Authentication** → No 400 errors
2. **Role Detection** → Correctly identifies as 'faculty'
3. **Dashboard Load** → Shows Faculty Dashboard
4. **Department Display** → Shows assigned department
5. **Complaints Load** → Shows department complaints

### ❌ Previous Errors:
1. **400 Bad Request** → Fixed constraint issues
2. **ensureUserRole errors** → Fixed role creation logic
3. **Profile missing** → Auto-creates from metadata
4. **Wrong dashboard** → Proper role-based routing

## Troubleshooting

### If still getting 400 errors:
1. **Check browser network tab** for specific error details
2. **Run database fix script** with correct email
3. **Verify unique constraints** exist on user_roles table
4. **Check RLS policies** aren't blocking operations

### If wrong dashboard shows:
1. **Verify role in database** using SQL query above
2. **Clear browser cache** completely
3. **Check user metadata** has correct role
4. **Re-run role fix** in database script

### If Faculty Dashboard shows "No Department":
1. **Check department in profiles table**
2. **Update department** using SQL script
3. **Verify department exists** in complaints table
4. **Contact admin** to assign proper department

## Manual Fixes

### Fix Faculty Role:
```sql
-- Replace email and run in Supabase SQL Editor
DELETE FROM public.user_roles 
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'faculty@example.com');

INSERT INTO public.user_roles (user_id, role)
SELECT id, 'faculty'
FROM auth.users 
WHERE email = 'faculty@example.com';
```

### Fix Department:
```sql
-- Replace email and department
UPDATE public.profiles 
SET department = 'Computer Science'
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'faculty@example.com');
```

### Create Missing Profile:
```sql
-- Replace email and details
INSERT INTO public.profiles (user_id, name, department)
SELECT id, 'Faculty Name', 'Department Name'
FROM auth.users 
WHERE email = 'faculty@example.com'
AND NOT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.users.id);
```

## Files Modified:
- `src/contexts/AuthContext.tsx` - Fixed role creation and error handling
- `src/pages/FacultyDashboard.tsx` - Fixed profile handling
- `fix_faculty_auth_issues.sql` - Complete database fix script

Faculty authentication should now work smoothly without 400 errors!