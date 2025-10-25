-- Debug Department Mismatch Between Faculty and Complaints
-- Run this to see why faculty can't see student complaints

-- STEP 1: Check what departments faculty users have
SELECT 'FACULTY DEPARTMENTS' as info,
       au.email,
       p.department as faculty_department,
       ur.role
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
WHERE ur.role = 'faculty'
ORDER BY au.email;

-- STEP 2: Check what departments are assigned to complaints
SELECT 'COMPLAINT DEPARTMENTS' as info,
       department,
       COUNT(*) as complaint_count,
       MIN(created_at) as first_complaint,
       MAX(created_at) as latest_complaint
FROM public.complaints
GROUP BY department
ORDER BY complaint_count DESC;

-- STEP 3: Check recent complaints and their departments
SELECT 'RECENT COMPLAINTS' as info,
       c.id,
       c.title,
       c.department,
       c.status,
       c.created_at,
       'Created by student' as source
FROM public.complaints c
ORDER BY c.created_at DESC
LIMIT 10;

-- STEP 4: Check if there's any overlap between faculty and complaint departments
SELECT 'DEPARTMENT OVERLAP CHECK' as info,
       f.faculty_department,
       f.faculty_count,
       COALESCE(c.complaint_count, 0) as complaints_in_dept,
       CASE 
         WHEN c.complaint_count > 0 THEN '✅ Faculty can see complaints'
         ELSE '❌ No complaints in faculty department'
       END as visibility_status
FROM (
  SELECT p.department as faculty_department, COUNT(*) as faculty_count
  FROM public.profiles p
  JOIN public.user_roles ur ON p.user_id = ur.user_id
  WHERE ur.role = 'faculty' AND p.department IS NOT NULL
  GROUP BY p.department
) f
LEFT JOIN (
  SELECT department, COUNT(*) as complaint_count
  FROM public.complaints
  GROUP BY department
) c ON f.faculty_department = c.department
ORDER BY f.faculty_department;

-- STEP 5: Show the suggest_department function output
SELECT 'SUGGEST_DEPARTMENT FUNCTION OUTPUT' as info,
       'Academic keywords → Academic Affairs' as rule1,
       'IT keywords → IT Services' as rule2,
       'Hostel keywords → Hostel & Accommodation' as rule3,
       'Default → General' as rule4,
       'Faculty departments are likely different!' as problem;

-- STEP 6: Check what the suggest_department function would return for sample complaints
SELECT 'DEPARTMENT SUGGESTION TEST' as info,
       title,
       description,
       department as current_dept,
       'Would suggest: ' || 
       CASE 
         WHEN LOWER(title || ' ' || description) ~ '(exam|grade|marks|professor|teacher|class|lecture|course|syllabus|assignment|test)' THEN 'Academic Affairs'
         WHEN LOWER(title || ' ' || description) ~ '(wifi|internet|computer|lab|software|network|portal|website|system|login|password)' THEN 'IT Services'
         WHEN LOWER(title || ' ' || description) ~ '(hostel|room|bed|mess|food|canteen|accommodation|roommate|warden)' THEN 'Hostel & Accommodation'
         ELSE 'General'
       END as suggested_dept
FROM public.complaints
ORDER BY created_at DESC
LIMIT 5;