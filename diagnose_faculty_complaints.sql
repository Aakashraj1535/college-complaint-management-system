-- Diagnose Faculty Complaints Loading Issues
-- Run this to identify why complaints aren't showing for faculty

-- STEP 1: Check faculty user setup
-- Replace 'faculty@test.com' with the actual faculty email
SELECT 'FACULTY USER SETUP' as info,
       au.email,
       p.name as profile_name,
       p.department as faculty_department,
       ur.role,
       CASE 
         WHEN p.department IS NULL THEN '❌ No department assigned'
         WHEN p.department = '' THEN '❌ Empty department'
         ELSE '✅ Department: ' || p.department
       END as department_status
FROM auth.users au
LEFT JOIN public.profiles p ON au.id = p.user_id
LEFT JOIN public.user_roles ur ON au.id = ur.user_id
WHERE au.email = 'faculty@test.com'  -- CHANGE THIS EMAIL
ORDER BY au.created_at DESC;

-- STEP 2: Check all complaints and their departments
SELECT 'ALL COMPLAINTS BY DEPARTMENT' as info,
       department,
       COUNT(*) as complaint_count,
       MIN(created_at) as oldest_complaint,
       MAX(created_at) as newest_complaint
FROM public.complaints 
GROUP BY department
ORDER BY complaint_count DESC;

-- STEP 3: Check specific complaints for faculty's department
SELECT 'COMPLAINTS FOR FACULTY DEPARTMENT' as info,
       c.id,
       c.title,
       c.department,
       c.status,
       c.created_at,
       c.student_id
FROM public.complaints c
WHERE c.department = (
  SELECT p.department 
  FROM public.profiles p 
  JOIN auth.users au ON p.user_id = au.id
  WHERE au.email = 'faculty@test.com'  -- CHANGE THIS EMAIL
)
ORDER BY c.created_at DESC
LIMIT 10;

-- STEP 4: Check if RLS policies are blocking access
-- Test the exact query that faculty dashboard runs
SELECT 'FACULTY DASHBOARD QUERY TEST' as info,
       c.*
FROM public.complaints c
JOIN public.profiles p ON c.department = p.department
JOIN auth.users au ON p.user_id = au.id
WHERE au.email = 'faculty@test.com'  -- CHANGE THIS EMAIL
ORDER BY c.created_at DESC
LIMIT 5;

-- STEP 5: Check RLS policies for complaints table
SELECT 'RLS POLICIES CHECK' as info,
       schemaname,
       tablename,
       policyname,
       permissive,
       roles,
       cmd,
       qual
FROM pg_policies 
WHERE tablename = 'complaints'
ORDER BY policyname;

-- STEP 6: Test direct department match
SELECT 'DIRECT DEPARTMENT MATCH TEST' as info,
       'Faculty Department:' as label,
       (SELECT p.department FROM public.profiles p JOIN auth.users au ON p.user_id = au.id WHERE au.email = 'faculty@test.com') as faculty_dept,
       'Complaints with this department:' as label2,
       COUNT(c.*) as matching_complaints
FROM public.complaints c
WHERE c.department = (
  SELECT p.department 
  FROM public.profiles p 
  JOIN auth.users au ON p.user_id = au.id
  WHERE au.email = 'faculty@test.com'  -- CHANGE THIS EMAIL
);

-- STEP 7: Check for case sensitivity or whitespace issues
SELECT 'DEPARTMENT NAME ANALYSIS' as info,
       'Faculty Department: "' || COALESCE(p.department, 'NULL') || '"' as faculty_dept,
       'Length: ' || COALESCE(LENGTH(p.department), 0) as dept_length,
       'Complaints Departments:' as separator,
       STRING_AGG(DISTINCT '"' || COALESCE(c.department, 'NULL') || '"', ', ') as complaint_depts
FROM public.profiles p
JOIN auth.users au ON p.user_id = au.id
CROSS JOIN public.complaints c
WHERE au.email = 'faculty@test.com'  -- CHANGE THIS EMAIL
GROUP BY p.department;

-- STEP 8: Create test complaint if none exist
-- Uncomment to create a test complaint for the faculty's department
-- INSERT INTO public.complaints (
--   student_id, 
--   title, 
--   description, 
--   department, 
--   status,
--   category,
--   priority
-- )
-- SELECT 
--   au.id,
--   'Test Complaint for Faculty',
--   'This is a test complaint to verify faculty can see complaints in their department.',
--   p.department,
--   'pending',
--   'Test',
--   'medium'
-- FROM auth.users au
-- JOIN public.profiles p ON au.id = p.user_id
-- WHERE au.email = 'faculty@test.com'  -- CHANGE THIS EMAIL
-- AND p.department IS NOT NULL;

-- STEP 9: Summary and recommendations
SELECT 'DIAGNOSIS SUMMARY' as info,
       CASE 
         WHEN faculty_dept IS NULL THEN 'Faculty has no department - assign department first'
         WHEN complaint_count = 0 THEN 'No complaints exist for department "' || faculty_dept || '" - create test complaint'
         WHEN complaint_count > 0 THEN 'Found ' || complaint_count || ' complaints - check RLS policies'
         ELSE 'Unknown issue'
       END as recommendation
FROM (
  SELECT 
    p.department as faculty_dept,
    COUNT(c.*) as complaint_count
  FROM public.profiles p
  JOIN auth.users au ON p.user_id = au.id
  LEFT JOIN public.complaints c ON c.department = p.department
  WHERE au.email = 'faculty@test.com'  -- CHANGE THIS EMAIL
  GROUP BY p.department
) summary;