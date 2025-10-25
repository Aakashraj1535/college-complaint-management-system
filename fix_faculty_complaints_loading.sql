-- COMPLETE FIX for Faculty Complaints Not Loading
-- Run this entire script in Supabase SQL Editor

-- STEP 1: Fix faculty user setup (replace email with your faculty user)
DO $$
DECLARE
    faculty_email TEXT := 'faculty@test.com'; -- CHANGE THIS TO YOUR FACULTY EMAIL
    faculty_user_id UUID;
    student_user_id UUID;
BEGIN
    -- Get faculty user ID
    SELECT id INTO faculty_user_id FROM auth.users WHERE email = faculty_email;
    
    IF faculty_user_id IS NULL THEN
        RAISE NOTICE 'Faculty user not found with email: %', faculty_email;
        RETURN;
    END IF;
    
    RAISE NOTICE 'Found faculty user: % (ID: %)', faculty_email, faculty_user_id;
    
    -- Ensure faculty has profile
    INSERT INTO public.profiles (user_id, name, department)
    VALUES (faculty_user_id, 'Faculty User', 'Computer Science')
    ON CONFLICT (user_id) DO UPDATE SET
        department = COALESCE(profiles.department, 'Computer Science'),
        name = COALESCE(profiles.name, 'Faculty User');
    
    -- Ensure faculty has correct role
    DELETE FROM public.user_roles WHERE user_id = faculty_user_id;
    INSERT INTO public.user_roles (user_id, role) VALUES (faculty_user_id, 'faculty');
    
    -- Get a student user for creating test complaints
    SELECT id INTO student_user_id FROM auth.users au
    JOIN public.user_roles ur ON au.id = ur.user_id
    WHERE ur.role = 'student' LIMIT 1;
    
    -- If no student exists, use the faculty user as student for test complaints
    IF student_user_id IS NULL THEN
        student_user_id := faculty_user_id;
    END IF;
    
    -- Create test complaints for the faculty department
    INSERT INTO public.complaints (
        student_id, title, description, department, status, category, priority, is_anonymous
    ) VALUES 
    (student_user_id, 'WiFi Connection Issues', 'The WiFi in the computer lab keeps disconnecting during classes.', 'Computer Science', 'pending', 'IT Services', 'medium', false),
    (student_user_id, 'Projector Not Working', 'The projector in room 101 is not displaying properly.', 'Computer Science', 'in_progress', 'Infrastructure - Classroom', 'high', false),
    (student_user_id, 'Lab Equipment Maintenance', 'Several computers in the lab need software updates.', 'Computer Science', 'pending', 'IT Services', 'low', false),
    (student_user_id, 'Course Material Access', 'Unable to access course materials on the portal.', 'Computer Science', 'completed', 'Academic - Course', 'medium', false)
    ON CONFLICT DO NOTHING;
    
    RAISE NOTICE 'Setup completed for faculty user: %', faculty_email;
END $$;

-- STEP 2: Verify the setup
SELECT 'FACULTY SETUP VERIFICATION' as info,
       au.email,
       p.name,
       p.department,
       ur.role,
       COUNT(c.*) as complaint_count
FROM auth.users au
JOIN public.profiles p ON au.id = p.user_id
JOIN public.user_roles ur ON au.id = ur.user_id
LEFT JOIN public.complaints c ON c.department = p.department
WHERE au.email = 'faculty@test.com'  -- CHANGE THIS EMAIL
GROUP BY au.email, p.name, p.department, ur.role;

-- STEP 3: Show all complaints for faculty department
SELECT 'COMPLAINTS FOR FACULTY DEPARTMENT' as info,
       c.id,
       c.title,
       c.department,
       c.status,
       c.priority,
       c.created_at
FROM public.complaints c
WHERE c.department = (
    SELECT p.department 
    FROM public.profiles p 
    JOIN auth.users au ON p.user_id = au.id 
    WHERE au.email = 'faculty@test.com'  -- CHANGE THIS EMAIL
)
ORDER BY c.created_at DESC;

-- STEP 4: Test the exact query that Faculty Dashboard runs
SELECT 'FACULTY DASHBOARD QUERY TEST' as info,
       c.*
FROM public.complaints c
WHERE c.department = (
    SELECT p.department 
    FROM public.profiles p 
    JOIN auth.users au ON p.user_id = au.id 
    WHERE au.email = 'faculty@test.com'  -- CHANGE THIS EMAIL
)
ORDER BY c.created_at DESC
LIMIT 10;