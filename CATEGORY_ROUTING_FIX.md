# Category Routing Fix - Student Complaints to Faculty Dashboard

## The Problem
Students select complaint categories (e.g., "Canteen & Mess") but faculty with that specialization don't see the complaints in their dashboard.

## Root Cause Analysis
1. **Student selects category**: "Canteen & Mess" 
2. **suggest_department function**: Overrides with different value
3. **Database stores**: `department` field gets function result, not student's category
4. **Faculty dashboard**: Looks for `department` = their `category_specialization`
5. **Result**: Mismatch = Faculty can't see complaints

## The Fix

### 1. Student Complaint Creation (StudentDashboard.tsx)
**Before**: Used suggest_department result as department
**After**: Uses student's selected category as department, with suggest_department as fallback

### 2. Database Cleanup (fix_category_routing.sql)
- Updates existing complaints to use `category` as `department`
- Creates test complaints for each category
- Verifies faculty can see complaints after fix

### 3. Function Update (update_suggest_department_for_categories.sql)
- Updates suggest_department to return exact category names
- Ensures function results match faculty specialization options
- Better keyword matching for accurate categorization

## How to Apply the Fix

### Step 1: Run Database Fixes
1. **Run**: `fix_category_routing.sql` in Supabase SQL Editor
   - Updates existing complaints to use proper routing
   - Creates test complaints for verification

2. **Run**: `update_suggest_department_for_categories.sql`
   - Updates the suggestion function for better accuracy

### Step 2: Test the System
1. **Create Faculty User**: Sign up with faculty role
2. **Select Specialization**: Choose "Canteen & Mess" 
3. **Create Student Complaint**: 
   - Login as student
   - Create complaint with category "Canteen & Mess"
   - Submit complaint
4. **Check Faculty Dashboard**: 
   - Login as faculty
   - Should see the complaint in dashboard

### Step 3: Debug if Needed
1. **Run**: `debug_category_routing.sql` to see current state
2. **Check browser console**: Faculty dashboard shows debug logs
3. **Verify database**: Check complaints table has correct routing

## Expected Flow After Fix

### ✅ **Correct Flow:**
1. **Student**: Selects "Canteen & Mess" category
2. **System**: Sets `department` = "Canteen & Mess"
3. **Faculty**: Specializes in "Canteen & Mess"
4. **Dashboard**: Shows complaint (department matches specialization)

### ❌ **Previous Flow:**
1. **Student**: Selects "Canteen & Mess" category  
2. **System**: suggest_department overrides with different value
3. **Faculty**: Specializes in "Canteen & Mess"
4. **Dashboard**: No complaints (mismatch)

## Verification Steps

### Check Student Complaint Creation:
1. **Browser Console**: Should show:
   ```
   Student selected category: Canteen & Mess
   Suggested department: [whatever function suggests]
   Final department assignment: Canteen & Mess
   ```

### Check Faculty Dashboard:
1. **Browser Console**: Should show:
   ```
   Fetching complaints for category: Canteen & Mess
   Found complaints: 1
   Sample complaint data: {category: "Canteen & Mess", department: "Canteen & Mess"}
   ```

### Check Database:
```sql
-- Should show matching values
SELECT category, department, title 
FROM complaints 
WHERE category = 'Canteen & Mess';
```

## Testing Different Categories

### Test Categories:
- **Infrastructure - Hostel**: Room/accommodation issues
- **Infrastructure - Classroom**: Classroom equipment issues  
- **Infrastructure - Lab**: Lab equipment/software issues
- **Academic - Course**: Course content issues
- **Academic - Exam**: Examination issues
- **Academic - Faculty**: Faculty behavior issues
- **Administrative - Fee**: Fee payment issues
- **Administrative - Certificate**: Document issues
- **Administrative - Library**: Library service issues
- **IT Services**: Network/computer issues
- **Canteen & Mess**: Food service issues
- **Security**: Safety/security issues
- **Others**: General issues

### For Each Category:
1. **Create faculty** with that specialization
2. **Create student complaint** in that category
3. **Verify faculty sees** the complaint

## Troubleshooting

### If Faculty Still Can't See Complaints:
1. **Check category spelling**: Must match exactly
2. **Run debug script**: `debug_category_routing.sql`
3. **Check browser console**: Look for debug logs
4. **Verify database**: Check department field matches specialization

### If New Complaints Don't Route Correctly:
1. **Check StudentDashboard logs**: Verify category assignment
2. **Test suggest_department function**: Run function tests
3. **Clear browser cache**: Refresh faculty dashboard

## Files Modified:
- `src/pages/StudentDashboard.tsx` - Fixed category assignment logic
- `src/pages/FacultyDashboard.tsx` - Added debugging logs
- `fix_category_routing.sql` - Database cleanup and test data
- `update_suggest_department_for_categories.sql` - Function improvements

The category routing should now work correctly, ensuring complaints reach faculty with matching specializations!