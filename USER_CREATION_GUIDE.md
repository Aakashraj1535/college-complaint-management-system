# Complete User Creation Guide

## The Problem
You're getting "Invalid login credentials" because the users don't exist in the authentication system yet.

## Solution: Create Users First, Then Assign Roles

### Step 1: Sign Up Users Through the App

Go to your registration page and create these test users:

1. **Admin User**:
   - Email: `admin@test.com`
   - Password: `password123`
   - Name: `Admin User`
   - Role: `admin` (select from dropdown)
   - Department: `Administration`

2. **Faculty User**:
   - Email: `faculty@test.com`
   - Password: `password123`
   - Name: `Faculty User`
   - Role: `faculty` (select from dropdown)
   - Department: `Computer Science` (or any department)

3. **Student User**:
   - Email: `student@test.com`
   - Password: `password123`
   - Name: `Student User`
   - Role: `student` (select from dropdown)
   - Department: `Computer Science`

### Step 2: Fix Roles in Database

After signing up, run `create_all_user_roles.sql` in your Supabase SQL Editor to ensure roles are properly assigned.

### Step 3: Test Login

Now you should be able to login with:
- `admin@test.com` / `password123` → Admin Dashboard
- `faculty@test.com` / `password123` → Faculty Dashboard  
- `student@test.com` / `password123` → Student Dashboard

## Why This Happens

The registration process should automatically create:
1. **Auth user** (in `auth.users`)
2. **Profile** (in `public.profiles`)
3. **Role** (in `public.user_roles`)

But sometimes the role assignment fails, so we fix it manually with SQL.

## Quick Test Sequence

1. **Sign up** all three users through the app
2. **Run SQL** script to fix any role issues
3. **Login** with each user type
4. **Verify** correct dashboard shows for each role

## Troubleshooting

### If signup fails:
- Check if email validation is required
- Check browser console for errors
- Try different email addresses

### If login still fails after signup:
- Check `auth.users` table to confirm user exists
- Check password is correct
- Try password reset if needed

### If wrong dashboard shows:
- Check `user_roles` table for correct role
- Run the SQL script to fix roles
- Clear browser cache and try again

## Expected Results

After completing these steps:
- ✅ Admin login → Admin Dashboard
- ✅ Faculty login → Faculty Dashboard with department complaints
- ✅ Student login → Student Dashboard with complaint form

The key is: **Sign up first, then fix roles with SQL!**