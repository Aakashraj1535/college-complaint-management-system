# Database Schema Fix for Complaint Submission

## Problem
You're getting these errors when trying to submit complaints:
1. `POST .../rpc/suggest_department 404 (Not Found)` - RPC function missing
2. `POST .../complaints?columns=... 400 (Bad Request)` - Missing database columns

## Root Cause
The database schema is missing required columns (`category`, `priority`, `is_anonymous`, `attachments`) and the `suggest_department` RPC function.

## Solution

### Step 1: Apply Database Migration
You need to run the SQL script in your Supabase dashboard:

1. Go to your Supabase dashboard: https://supabase.com/dashboard
2. Navigate to your project: `jmhzntjewubiikflkumy`
3. Go to **SQL Editor**
4. Copy and paste the contents of `fix_database_schema.sql` 
5. Click **Run**

### Step 2: Verify the Fix
After applying the migration:

1. Open your application
2. Go to Student Dashboard
3. Click the **"Test Database"** button
4. You should see a success message confirming all functions work

### Step 3: Test Complaint Submission
Try submitting a complaint - it should now work without errors.

## What Was Fixed

### Frontend Changes:
- Added graceful error handling for missing RPC functions
- Improved error messages for better debugging
- Added database schema testing functionality
- Made complaint submission more robust

### Database Changes (via SQL script):
- Added missing columns: `category`, `priority`, `is_anonymous`, `attachments`
- Created/fixed the `suggest_department` RPC function
- Added proper indexes for performance
- Set appropriate permissions

## Files Modified:
- `src/pages/StudentDashboard.tsx` - Enhanced error handling and testing
- `fix_database_schema.sql` - Database migration script
- `supabase/migrations/20251021000000_add_missing_complaint_columns.sql` - Migration file

## Testing:
Use the new "Test Database" button in the Student Dashboard to verify everything is working correctly.