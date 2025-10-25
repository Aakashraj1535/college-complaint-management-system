-- Quick Test for Faculty Dashboard
-- Run this to verify faculty can see complaints

-- STEP 1: Set up faculty user (replace email)
UPDATE public.profiles 
SET department = 'Computer Science'
WHERE user_id = (SELECT id FROM auth.users WHERE email = 'faculty@test.com');

-- STEP 2: Create a test complaint
INSERT INTO public.complaints (
    student_id,
    title,
    description,
    department,
    status,
    category,
    priority
) VALUES (
    (SELECT id FROM auth.users LIMIT 1),
    'Test Complaint - Faculty Dashboard',
    'This is a test complaint to verify faculty dashboard is working.',
    'Computer Science',
    'pending',
    'Test Category',
    'medium'
) ON CONFLICT DO NOTHING;

-- STEP 3: Verify setup
SELECT 
    'Faculty can see this complaint:' as info,
    c.title,
    c.department,
    c.status,
    p.department as faculty_dept
FROM public.complaints c
CROSS JOIN public.profiles p
JOIN auth.users au ON p.user_id = au.id
WHERE au.email = 'faculty@test.com'
AND c.department = p.department;