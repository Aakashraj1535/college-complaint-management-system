# Faculty Can't See Student Complaints - Department Mismatch Fix

## The Problem
- **Admin Dashboard**: Shows all complaints (works correctly)
- **Faculty Dashboard**: Shows no complaints (department mismatch)
- **Root Cause**: `suggest_department` function returns service departments, but faculty have academic departments

## Department Mismatch Details

### What suggest_department Returns:
- 'Academic Affairs'
- 'IT Services'
- 'Hostel & Accommodation'
- 'Library Services'
- 'Transport'
- 'Sports & Recreation'
- 'Health Services'
- 'Facilities & Maintenance'
- 'General'

### What Faculty Departments Are:
- 'Computer Science'
- 'Mathematics'
- 'Physics'
- 'Chemistry'
- 'English'
- 'Business Administration'
- etc.

### Result:
**No overlap = Faculty can't see any complaints!**

## Solutions (Choose One)

### Solution 1: Quick Fix - Map All to Faculty Department
**Use**: `quick_fix_faculty_complaints.sql`
- Maps ALL complaints to faculty's department
- Faculty sees ALL student complaints
- Simple but not realistic for multi-faculty setup

### Solution 2: Smart Mapping - Map Services to Academic Departments  
**Use**: `fix_department_mapping.sql`
- Maps service departments to relevant academic departments
- More realistic department assignment
- Works with multiple faculty members

### Solution 3: Manual Assignment - Set Specific Departments
**Use**: Custom SQL based on your needs
- Manually assign complaints to specific departments
- Most control but requires manual work

## Recommended Fix (Solution 2)

### Step 1: Run Smart Mapping
Use `fix_department_mapping.sql` in Supabase SQL Editor:
- Updates suggest_department function to return academic departments
- Maps existing complaints to academic departments
- Ensures faculty users have proper departments

### Step 2: Verify Fix
Check that complaints now appear in Faculty Dashboard:
1. **Login as faculty user**
2. **Should see complaints** that were previously invisible
3. **Check debug panel** shows complaints count > 0

### Step 3: Test New Complaints
1. **Login as student**
2. **Create new complaint**
3. **Login as faculty** - should see the new complaint

## Quick Test (Solution 1)

If you want immediate results:

### Step 1: Use Quick Fix
Run `quick_fix_faculty_complaints.sql`:
- Change the email to your faculty user
- Makes ALL complaints visible to faculty

### Step 2: Test Immediately
- Login as faculty
- Should see all existing complaints

## Expected Results After Fix

### ✅ Faculty Dashboard Shows:
- **Complaints Count**: > 0 (not empty anymore)
- **Complaints Table**: Lists student complaints
- **Stats**: Correct pending/in-progress/completed counts
- **Debug Panel**: Shows complaints data

### ✅ New Student Complaints:
- **Automatically assigned** to correct academic department
- **Visible to faculty** in that department
- **Still visible to admin** (admin sees everything)

## Verification Queries

### Check Department Mapping:
```sql
-- See current department distribution
SELECT department, COUNT(*) as count
FROM public.complaints 
GROUP BY department;

-- Check faculty departments
SELECT au.email, p.department 
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
WHERE ur.role = 'faculty';
```

### Test Faculty Visibility:
```sql
-- Check what faculty can see
SELECT 
  au.email as faculty,
  p.department as faculty_dept,
  COUNT(c.*) as visible_complaints
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
LEFT JOIN public.complaints c ON c.department = p.department
WHERE ur.role = 'faculty'
GROUP BY au.email, p.department;
```

## Files Created:
- `debug_department_mismatch.sql` - Diagnose the mismatch
- `fix_department_mapping.sql` - Smart mapping solution
- `quick_fix_faculty_complaints.sql` - Quick fix solution

Choose the solution that best fits your needs - Quick Fix for immediate results, or Smart Mapping for a proper long-term solution!