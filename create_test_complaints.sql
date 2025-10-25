-- Create Test Complaints for Faculty Dashboard Testing
-- Run this to create sample complaints for faculty to see

-- STEP 1: Check what departments exist for faculty users
SELECT 'FACULTY DEPARTMENTS' as info,
       au.email,
       p.department,
       ur.role
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
WHERE ur.role = 'faculty'
AND p.department IS NOT NULL;

-- STEP 2: Create test complaints for each faculty department
-- This will create sample complaints that faculty can see

-- Get a student user to create complaints from
WITH student_user AS (
  SELECT au.id as student_id
  FROM auth.users au
  JOIN public.user_roles ur ON au.id = ur.user_id
  WHERE ur.role = 'student'
  LIMIT 1
),
faculty_departments AS (
  SELECT DISTINCT p.department
  FROM public.profiles p
  JOIN public.user_roles ur ON p.user_id = ur.user_id
  WHERE ur.role = 'faculty'
  AND p.department IS NOT NULL
)
INSERT INTO public.complaints (
  student_id,
  title,
  description,
  department,
  status,
  category,
  priority,
  is_anonymous
)
SELECT 
  s.student_id,
  'Test Complaint - ' || fd.department || ' Issue #' || generate_series,
  'This is a test complaint for the ' || fd.department || ' department. Faculty should be able to see and manage this complaint.',
  fd.department,
  CASE generate_series % 4
    WHEN 0 THEN 'pending'
    WHEN 1 THEN 'in_progress'
    WHEN 2 THEN 'completed'
    ELSE 'pending'
  END,
  CASE generate_series % 3
    WHEN 0 THEN 'Infrastructure - Classroom'
    WHEN 1 THEN 'Academic - Course'
    ELSE 'IT Services'
  END,
  CASE generate_series % 3
    WHEN 0 THEN 'low'
    WHEN 1 THEN 'medium'
    ELSE 'high'
  END,
  false
FROM student_user s
CROSS JOIN faculty_departments fd
CROSS JOIN generate_series(1, 3)  -- Create 3 complaints per department
WHERE NOT EXISTS (
  -- Only create if no complaints exist for this department
  SELECT 1 FROM public.complaints c WHERE c.department = fd.department
);

-- STEP 3: Verify test complaints were created
SELECT 'TEST COMPLAINTS CREATED' as info,
       department,
       COUNT(*) as complaint_count,
       STRING_AGG(status, ', ') as statuses
FROM public.complaints
GROUP BY department
ORDER BY department;

-- STEP 4: Check specific complaints for a faculty department
-- Replace 'Computer Science' with actual faculty department
SELECT 'COMPLAINTS FOR SPECIFIC DEPARTMENT' as info,
       c.id,
       c.title,
       c.department,
       c.status,
       c.priority,
       c.created_at
FROM public.complaints c
WHERE c.department = 'Computer Science'  -- CHANGE THIS TO ACTUAL DEPARTMENT
ORDER BY c.created_at DESC;

-- STEP 5: Manual complaint creation for specific faculty
-- Uncomment and modify to create complaints for specific department
-- INSERT INTO public.complaints (
--   student_id,
--   title,
--   description,
--   department,
--   status,
--   category,
--   priority
-- ) VALUES (
--   (SELECT au.id FROM auth.users au JOIN public.user_roles ur ON au.id = ur.user_id WHERE ur.role = 'student' LIMIT 1),
--   'WiFi Issues in Lab',
--   'The WiFi connection in the computer lab is very slow and keeps disconnecting.',
--   'Computer Science',  -- Change to faculty department
--   'pending',
--   'IT Services',
--   'medium'
-- );

-- STEP 6: Verify faculty can see complaints
SELECT 'FACULTY ACCESS TEST' as info,
       'Faculty Email: ' || au.email as faculty_info,
       'Department: ' || p.department as dept_info,
       'Complaints in Department: ' || COUNT(c.*) as complaint_count
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
LEFT JOIN public.complaints c ON c.department = p.department
WHERE ur.role = 'faculty'
GROUP BY au.email, p.department
ORDER BY au.email;