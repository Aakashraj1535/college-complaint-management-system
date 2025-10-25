-- Fix Category Routing for Faculty Dashboard
-- Ensure complaints reach faculty with matching specializations

-- STEP 1: Check current situation
SELECT 'BEFORE FIX - COMPLAINT ROUTING' as info,
       c.category as student_selected,
       c.department as currently_assigned_to,
       COUNT(*) as complaint_count
FROM public.complaints c
WHERE c.category IS NOT NULL
GROUP BY c.category, c.department
ORDER BY c.category;

-- STEP 2: Update existing complaints to use category as department
-- This ensures complaints go to faculty with matching specialization
UPDATE public.complaints 
SET department = category 
WHERE category IS NOT NULL 
AND category != '' 
AND (department != category OR department IS NULL);

-- STEP 3: Verify the fix
SELECT 'AFTER FIX - COMPLAINT ROUTING' as info,
       c.category as student_selected,
       c.department as now_assigned_to,
       COUNT(*) as complaint_count,
       'Should match now!' as status
FROM public.complaints c
WHERE c.category IS NOT NULL
GROUP BY c.category, c.department
ORDER BY c.category;

-- STEP 4: Test faculty visibility after fix
SELECT 'FACULTY VISIBILITY AFTER FIX' as info,
       au.email as faculty_email,
       p.category_specialization as faculty_specializes_in,
       COUNT(c.*) as complaints_they_can_see,
       CASE 
         WHEN COUNT(c.*) > 0 THEN '✅ Faculty can see complaints'
         ELSE '❌ No complaints visible'
       END as visibility_status
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
LEFT JOIN public.complaints c ON c.department = p.category_specialization
WHERE ur.role = 'faculty'
GROUP BY au.email, p.category_specialization
ORDER BY au.email;

-- STEP 5: Create test complaints for each category to verify routing
INSERT INTO public.complaints (
  student_id, 
  title, 
  description, 
  category, 
  department, 
  status, 
  priority
) VALUES 
-- Get a student user for test complaints
((SELECT au.id FROM auth.users au JOIN public.user_roles ur ON au.id = ur.user_id WHERE ur.role = 'student' LIMIT 1),
 'Test Canteen Complaint', 
 'Food quality issue in canteen', 
 'Canteen & Mess', 
 'Canteen & Mess', 
 'pending', 
 'medium'),

((SELECT au.id FROM auth.users au JOIN public.user_roles ur ON au.id = ur.user_id WHERE ur.role = 'student' LIMIT 1),
 'Test IT Complaint', 
 'WiFi not working in lab', 
 'IT Services', 
 'IT Services', 
 'pending', 
 'high'),

((SELECT au.id FROM auth.users au JOIN public.user_roles ur ON au.id = ur.user_id WHERE ur.role = 'student' LIMIT 1),
 'Test Infrastructure Complaint', 
 'Classroom projector broken', 
 'Infrastructure - Classroom', 
 'Infrastructure - Classroom', 
 'pending', 
 'medium')
ON CONFLICT DO NOTHING;

-- STEP 6: Final verification - show complete routing
SELECT 'FINAL ROUTING VERIFICATION' as info,
       c.category as student_category,
       c.department as routed_to_department,
       COUNT(*) as complaint_count,
       STRING_AGG(DISTINCT f.faculty_email, ', ') as faculty_who_can_see
FROM public.complaints c
LEFT JOIN (
  SELECT 
    p.category_specialization,
    au.email as faculty_email
  FROM public.profiles p
  JOIN auth.users au ON p.user_id = au.id
  JOIN public.user_roles ur ON au.id = ur.user_id
  WHERE ur.role = 'faculty'
) f ON c.department = f.category_specialization
WHERE c.category IS NOT NULL
GROUP BY c.category, c.department
ORDER BY c.category;