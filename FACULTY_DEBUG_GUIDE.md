# Faculty Dashboard Debug Guide

## Problem
Faculty users can sign in but the Faculty Dashboard is not showing.

## Possible Causes

1. **No Faculty Role**: The user doesn't have 'faculty' role in user_roles table
2. **Role Loading Issue**: The role is not being fetched properly
3. **Navigation Issue**: The routing is not working correctly
4. **Department Missing**: Faculty dashboard requires a department

## Debug Steps

### Step 1: Check User Role in Database
Run `fix_faculty_role.sql` to see:
- What users exist
- What roles they have
- If faculty user has the correct role

### Step 2: Check Browser Console
When you sign in as faculty, check the browser console for:
- Authentication logs
- Role fetching logs
- Navigation errors
- Any JavaScript errors

### Step 3: Check Network Tab
Look for:
- Successful login request
- Role fetching request to user_roles table
- Any failed API calls

### Step 4: Manual Navigation Test
After signing in as faculty:
1. Manually go to `/faculty` in the URL
2. See if the Faculty Dashboard loads
3. If it loads, the issue is in automatic navigation
4. If it doesn't load, the issue is in role/authentication

## Quick Fixes

### Fix 1: Add Faculty Role
If the user doesn't have faculty role:

```sql
-- Replace with actual faculty email
INSERT INTO public.user_roles (user_id, role)
SELECT au.id, 'faculty'
FROM auth.users au
WHERE au.email = 'faculty@test.com'
AND NOT EXISTS (
  SELECT 1 FROM public.user_roles ur 
  WHERE ur.user_id = au.id AND ur.role = 'faculty'
);
```

### Fix 2: Ensure Department is Set
Faculty dashboard needs a department:

```sql
-- Update faculty user's department
UPDATE public.profiles 
SET department = 'Computer Science'  -- Change to actual department
WHERE user_id = (
  SELECT id FROM auth.users WHERE email = 'faculty@test.com'
);
```

### Fix 3: Test with Manual Navigation
1. Sign in as faculty
2. Go to `/faculty` manually in browser
3. If it works, the issue is in Index.tsx navigation logic

## Expected Behavior

1. **Sign in** → User authenticated
2. **Role fetch** → Gets 'faculty' from user_roles table  
3. **Navigation** → Redirects to `/faculty`
4. **Dashboard loads** → Shows Faculty Dashboard with department complaints

## Common Issues

### Issue 1: "Loading forever"
- Role is not being fetched
- Check user_roles table for the user

### Issue 2: "Redirects to wrong dashboard"
- User has wrong role (student/admin instead of faculty)
- Check and update role in database

### Issue 3: "Dashboard loads but no data"
- Department not set in profiles table
- Faculty dashboard filters by department

### Issue 4: "Access denied"
- RLS policies might be blocking faculty access
- Check if faculty can read complaints table

## Testing Steps

1. **Create faculty user**: Sign up with faculty credentials
2. **Add faculty role**: Run SQL to add 'faculty' role
3. **Set department**: Update profiles table with department
4. **Test login**: Should redirect to Faculty Dashboard
5. **Verify data**: Should show complaints for that department

Use the debug script to identify exactly where the issue is occurring!