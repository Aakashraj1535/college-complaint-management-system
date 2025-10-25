# Admin User Setup Guide - CORRECTED

## Problem
You're getting "Invalid login credentials" when trying to sign in as admin. The issue is that roles are stored in a separate `user_roles` table, not in the `profiles` table.

## Database Structure
- `auth.users` - Supabase authentication users
- `public.profiles` - User profile information (name, department)  
- `public.user_roles` - User roles (student, faculty, admin)

## Solution Steps

### Step 1: Check Existing Users
Run `fix_admin_setup.sql` in your Supabase SQL Editor to see what users exist.

### Step 2: Create Admin User

#### Option A: Sign Up First, Then Promote (Recommended)
1. Go to your application's registration page
2. Sign up with admin credentials (e.g., `admin@test.com` / `password123`)
3. Then run this SQL to make them admin:

```sql
-- Replace 'admin@test.com' with your actual admin email
INSERT INTO public.user_roles (user_id, role)
SELECT au.id, 'admin'::app_role
FROM auth.users au
WHERE au.email = 'admin@test.com'
AND NOT EXISTS (
  SELECT 1 FROM public.user_roles ur 
  WHERE ur.user_id = au.id AND ur.role = 'admin'
);
```

#### Option B: Make Existing User Admin
If a user already signed up but isn't admin:

```sql
-- Replace with the actual email
INSERT INTO public.user_roles (user_id, role)
SELECT au.id, 'admin'::app_role
FROM auth.users au
WHERE au.email = 'your-email@example.com'
AND NOT EXISTS (
  SELECT 1 FROM public.user_roles ur 
  WHERE ur.user_id = au.id AND ur.role = 'admin'
);
```

### Step 3: Verify Admin Creation
```sql
-- Check if admin was created successfully
SELECT 
  au.email,
  p.name,
  ur.role
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
WHERE ur.role = 'admin';
```

### Step 4: Test Login
1. Try logging in with the admin credentials
2. You should be redirected to the admin dashboard

## Quick Setup for Testing

### Step-by-Step:
1. **Sign up** through your app with: `admin@test.com` / `password123`
2. **Run this SQL** in Supabase SQL Editor:
   ```sql
   INSERT INTO public.user_roles (user_id, role)
   SELECT au.id, 'admin'::app_role
   FROM auth.users au
   WHERE au.email = 'admin@test.com'
   AND NOT EXISTS (
     SELECT 1 FROM public.user_roles ur 
     WHERE ur.user_id = au.id AND ur.role = 'admin'
   );
   ```
3. **Login** with the same credentials

## Verification Commands
After setup, verify everything works:

```sql
-- Check admin users
SELECT 
  au.email,
  p.name,
  ur.role,
  p.department
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
WHERE ur.role = 'admin';

-- Check all available roles
SELECT enumlabel FROM pg_enum WHERE enumtypid = (
  SELECT oid FROM pg_type WHERE typname = 'app_role'
);
```

## Common Issues & Solutions

### Issue 1: "User not found"
- **Solution**: Sign up first through the registration page

### Issue 2: "Invalid credentials" 
- **Solution**: Check password or use password reset

### Issue 3: "User exists but no admin access"
- **Solution**: Add admin role using the INSERT INTO user_roles query

### Issue 4: "Profile doesn't exist"
- Usually created automatically, but if needed:
```sql
INSERT INTO public.profiles (user_id, name, department)
SELECT id, 'Admin User', 'Administration'
FROM auth.users 
WHERE email = 'your-admin-email@example.com'
AND NOT EXISTS (SELECT 1 FROM public.profiles WHERE user_id = auth.users.id);
```

The admin should now be able to log in and access the admin dashboard!