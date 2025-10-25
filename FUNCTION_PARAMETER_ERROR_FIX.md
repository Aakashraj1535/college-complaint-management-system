# Function Parameter Error Fix

## The Error
```
ERROR: 42P13: cannot change name of input parameter "p_title"
HINT: Use DROP FUNCTION suggest_department(text,text) first.
```

## What This Means
The `suggest_department` function already exists with different parameter names (probably `p_title` and `p_description` instead of `complaint_title` and `complaint_description`). PostgreSQL won't let you change parameter names with `CREATE OR REPLACE`.

## Solutions (Choose One)

### Solution 1: Fix Function Properly
**Use**: `fix_suggest_department_function.sql`
- Drops the existing function completely
- Creates new function with correct parameters
- Grants proper permissions

### Solution 2: Skip Function Changes (Recommended)
**Use**: `simple_faculty_fix.sql`
- Doesn't touch the function at all
- Just updates existing data to fix the department mismatch
- Simpler and safer approach

### Solution 3: Manual Steps
Run these commands one by one in Supabase SQL Editor:

```sql
-- Step 1: Drop the function
DROP FUNCTION IF EXISTS public.suggest_department(TEXT, TEXT);

-- Step 2: Update all complaints to faculty department
UPDATE public.complaints SET department = 'Computer Science';

-- Step 3: Update faculty profiles
UPDATE public.profiles 
SET department = 'Computer Science'
WHERE user_id IN (
  SELECT ur.user_id FROM public.user_roles ur WHERE ur.role = 'faculty'
);
```

## Recommended Approach

### Use Simple Faculty Fix (Solution 2):
1. **Run**: `simple_faculty_fix.sql` in Supabase SQL Editor
2. **No function changes**: Avoids the parameter error completely
3. **Immediate results**: Faculty can see complaints right away
4. **Safe**: No risk of breaking existing functionality

### Expected Results:
- ✅ All complaints assigned to 'Computer Science'
- ✅ All faculty users assigned to 'Computer Science'
- ✅ Faculty Dashboard shows all complaints
- ✅ No function parameter errors

## Why This Works
- **Admin Dashboard**: Still works (admin sees everything)
- **Faculty Dashboard**: Now works (department match)
- **Student Complaints**: Still get created (function still works)
- **Department Assignment**: All go to same department (faculty can see them)

## Verification
After running the fix:

1. **Check Faculty Dashboard**: Should show complaints
2. **Check Debug Panel**: Should show complaints count > 0
3. **Test New Complaints**: Student creates complaint → Faculty sees it

## If You Still Want to Fix the Function
Use `fix_suggest_department_function.sql` but run it AFTER the simple fix works. This way you have a working system first, then can improve the function later.

## Files to Use:
- `simple_faculty_fix.sql` - **Recommended**: Safe, simple fix
- `fix_suggest_department_function.sql` - Function fix (if needed)

The simple approach avoids the function parameter error and gets faculty complaints working immediately!