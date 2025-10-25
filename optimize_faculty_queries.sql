-- Optimize Faculty Dashboard Queries
-- Run this to improve query performance

-- STEP 1: Check current indexes
SELECT 'EXISTING INDEXES' as info,
       schemaname,
       tablename,
       indexname,
       indexdef
FROM pg_indexes 
WHERE tablename IN ('complaints', 'profiles')
AND schemaname = 'public'
ORDER BY tablename, indexname;

-- STEP 2: Add performance indexes for faculty queries
-- Index for complaints by department (most important for faculty)
CREATE INDEX IF NOT EXISTS idx_complaints_department_created_at 
ON public.complaints(department, created_at DESC);

-- Index for complaints by department and status
CREATE INDEX IF NOT EXISTS idx_complaints_department_status 
ON public.complaints(department, status);

-- Index for profiles by user_id (should already exist but ensure it's there)
CREATE INDEX IF NOT EXISTS idx_profiles_user_id 
ON public.profiles(user_id);

-- STEP 3: Analyze query performance
-- Check if the indexes are being used
EXPLAIN (ANALYZE, BUFFERS) 
SELECT * FROM public.complaints 
WHERE department = 'Computer Science' 
ORDER BY created_at DESC;

-- STEP 4: Update table statistics for better query planning
ANALYZE public.complaints;
ANALYZE public.profiles;

-- STEP 5: Check query performance improvement
SELECT 'PERFORMANCE CHECK' as info,
       'Complaints by department should now be faster' as note,
       COUNT(*) as total_complaints,
       COUNT(DISTINCT department) as departments
FROM public.complaints;

-- STEP 6: Verify indexes were created
SELECT 'NEW INDEXES' as info,
       indexname,
       indexdef
FROM pg_indexes 
WHERE tablename = 'complaints'
AND indexname LIKE 'idx_complaints_department%'
ORDER BY indexname;