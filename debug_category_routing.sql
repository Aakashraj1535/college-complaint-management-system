-- Debug Category Routing Issue
-- Check why complaints aren't reaching the right faculty

-- STEP 1: Check what categories students are selecting
SELECT 'STUDENT COMPLAINT CATEGORIES' as info,
       category,
       COUNT(*) as complaint_count,
       department,
       'Student selected vs System assigned' as note
FROM public.complaints
WHERE created_at > NOW() - INTERVAL '7 days'  -- Recent complaints
GROUP BY category, department
ORDER BY complaint_count DESC;

-- STEP 2: Check faculty specializations
SELECT 'FACULTY SPECIALIZATIONS' as info,
       au.email,
       p.category_specialization,
       p.department,
       'Faculty can see complaints in this category' as note
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
WHERE ur.role = 'faculty'
ORDER BY p.category_specialization;

-- STEP 3: Check if complaints are being assigned to department field correctly
SELECT 'COMPLAINT ASSIGNMENT CHECK' as info,
       c.title,
       c.category as student_selected_category,
       c.department as assigned_to_department,
       CASE 
         WHEN c.category = c.department THEN '✅ Correct assignment'
         WHEN c.category != c.department THEN '❌ Mismatch: ' || c.category || ' → ' || c.department
         WHEN c.category IS NULL THEN '⚠️ No category selected'
         WHEN c.department IS NULL THEN '⚠️ No department assigned'
         ELSE '❓ Unknown issue'
       END as assignment_status
FROM public.complaints c
ORDER BY c.created_at DESC
LIMIT 10;

-- STEP 4: Check suggest_department function behavior
SELECT 'SUGGEST_DEPARTMENT FUNCTION TEST' as info,
       'Canteen complaint' as test_case,
       public.suggest_department('Food Quality Issue', 'The food in the canteen is not good') as suggested_dept;

SELECT 'SUGGEST_DEPARTMENT FUNCTION TEST 2' as info,
       'IT complaint' as test_case,
       public.suggest_department('WiFi Problem', 'WiFi is not working in the lab') as suggested_dept;

-- STEP 5: Check if faculty can see complaints in their category
SELECT 'FACULTY VISIBILITY TEST' as info,
       au.email as faculty_email,
       p.category_specialization as faculty_category,
       COUNT(c.*) as visible_complaints,
       STRING_AGG(c.title, '; ') as complaint_titles
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
LEFT JOIN public.complaints c ON c.department = p.category_specialization
WHERE ur.role = 'faculty'
GROUP BY au.email, p.category_specialization
ORDER BY au.email;

-- STEP 6: Show the exact mismatch
SELECT 'CATEGORY MISMATCH ANALYSIS' as info,
       'Student Categories:' as label1,
       STRING_AGG(DISTINCT c.category, ', ') as student_categories,
       'Faculty Categories:' as label2,
       (SELECT STRING_AGG(DISTINCT p.category_specialization, ', ') 
        FROM public.profiles p 
        JOIN public.user_roles ur ON p.user_id = ur.user_id 
        WHERE ur.role = 'faculty') as faculty_categories,
       'Department Assignments:' as label3,
       STRING_AGG(DISTINCT c.department, ', ') as assigned_departments
FROM public.complaints c;