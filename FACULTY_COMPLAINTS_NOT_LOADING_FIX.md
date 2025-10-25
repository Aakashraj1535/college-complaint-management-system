# Faculty Complaints Not Loading - Diagnosis & Fix

## The Problem
Faculty Dashboard is loading but showing "No complaints assigned to your department" even when complaints should exist.

## Possible Causes
1. **No Department Assigned**: Faculty user has no department in profile
2. **No Complaints Exist**: No complaints created for faculty's department
3. **Department Name Mismatch**: Complaints have different department name than faculty
4. **RLS Policy Issues**: Database policies blocking faculty access
5. **Case Sensitivity**: Department names don't match exactly (case/whitespace)

## Diagnostic Steps

### Step 1: Run Diagnosis Script
Use `diagnose_faculty_complaints.sql` in Supabase SQL Editor:
1. **Replace email**: Change `'faculty@test.com'` to actual faculty email
2. **Run script**: Will show detailed diagnosis
3. **Check results**: Identifies the specific issue

### Step 2: Check Browser Console
1. **Open Developer Tools** (F12)
2. **Go to Console tab**
3. **Login as faculty user**
4. **Look for debug logs** showing:
   - Faculty profile data
   - Department name
   - Complaints query results
   - Number of complaints found

### Step 3: Check Debug Panel
In development mode, the Faculty Dashboard shows a debug panel with:
- User ID
- Profile information
- Department assignment
- Complaints count
- Loading status
- Error messages

## Common Issues & Fixes

### Issue 1: Faculty Has No Department
**Symptoms**: Debug shows "Department: Not set"
**Fix**: Set department in database
```sql
UPDATE public.profiles 
SET department = 'Computer Science'  -- Change to actual department
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'faculty@test.com');
```

### Issue 2: No Complaints Exist for Department
**Symptoms**: Debug shows "Complaints Count: 0"
**Fix**: Create test complaints using `create_test_complaints.sql`

### Issue 3: Department Name Mismatch
**Symptoms**: Faculty has department but complaints have different department names
**Fix**: Check exact department names and fix mismatches
```sql
-- Check faculty department
SELECT department FROM public.profiles p 
JOIN auth.users au ON p.user_id = au.id 
WHERE au.email = 'faculty@test.com';

-- Check complaint departments
SELECT DISTINCT department FROM public.complaints;

-- Fix department name if needed
UPDATE public.complaints 
SET department = 'Computer Science'  -- Faculty's department
WHERE department = 'CS' OR department = 'comp sci';  -- Wrong variations
```

### Issue 4: RLS Policy Blocking Access
**Symptoms**: Query runs but returns no results despite complaints existing
**Fix**: Check RLS policies allow faculty access
```sql
-- Check current policies
SELECT * FROM pg_policies WHERE tablename = 'complaints';

-- Test direct access (run as superuser)
SELECT * FROM public.complaints WHERE department = 'Computer Science';
```

### Issue 5: Case Sensitivity Issues
**Symptoms**: Department names look the same but don't match
**Fix**: Normalize department names
```sql
-- Check for case/whitespace issues
SELECT 
  '"' || department || '"' as quoted_dept,
  LENGTH(department) as dept_length
FROM public.complaints 
GROUP BY department;

-- Fix case issues
UPDATE public.complaints 
SET department = TRIM(INITCAP(department));

UPDATE public.profiles 
SET department = TRIM(INITCAP(department));
```

## Quick Fixes

### Create Test Environment
1. **Set faculty department**:
```sql
UPDATE public.profiles 
SET department = 'Computer Science'
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'faculty@test.com');
```

2. **Create test complaints**:
```sql
INSERT INTO public.complaints (student_id, title, description, department, status, category, priority)
VALUES (
  (SELECT id FROM auth.users WHERE email LIKE '%student%' LIMIT 1),
  'Test Complaint for Faculty',
  'This is a test complaint that faculty should be able to see.',
  'Computer Science',
  'pending',
  'Test Category',
  'medium'
);
```

3. **Verify setup**:
```sql
SELECT 
  'Faculty: ' || au.email as info,
  'Department: ' || p.department as dept,
  'Complaints: ' || COUNT(c.*) as count
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
LEFT JOIN public.complaints c ON c.department = p.department
WHERE au.email = 'faculty@test.com'
GROUP BY au.email, p.department;
```

## Expected Results After Fix

### ✅ Working Faculty Dashboard:
1. **Department shows**: Faculty's assigned department name
2. **Stats show numbers**: Total, pending, in progress, completed counts
3. **Complaints table**: Shows complaints for faculty's department
4. **Debug panel**: Shows correct data (in development)

### 🔍 Debug Information Shows:
- **Profile**: Valid profile object with department
- **Department**: Specific department name (not "Not set")
- **Complaints Count**: Number > 0 if complaints exist
- **Loading**: False when data loaded
- **Error**: None

## Verification Steps

1. **Check faculty setup**:
   - Faculty user has profile ✅
   - Profile has department assigned ✅
   - User has 'faculty' role ✅

2. **Check complaints exist**:
   - Complaints table has data ✅
   - Complaints have matching department ✅
   - Department names match exactly ✅

3. **Check access**:
   - RLS policies allow faculty access ✅
   - Query returns expected results ✅
   - Frontend displays complaints ✅

## Files Modified:
- `src/pages/FacultyDashboard.tsx` - Added debugging and better error handling
- `diagnose_faculty_complaints.sql` - Comprehensive diagnosis script
- `create_test_complaints.sql` - Create test data for faculty

Run the diagnosis script first to identify the specific issue, then apply the appropriate fix!