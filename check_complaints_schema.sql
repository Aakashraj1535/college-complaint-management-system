-- Check if complaints table has all required columns
-- Run this to verify your complaints table is ready

SELECT 'COMPLAINTS TABLE STRUCTURE' as info,
       column_name, 
       data_type, 
       is_nullable,
       column_default
FROM information_schema.columns 
WHERE table_name = 'complaints' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Test if we can insert a complaint with all fields
SELECT 'REQUIRED COLUMNS CHECK' as info,
       CASE 
         WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'complaints' AND column_name = 'category') THEN '✅ category exists'
         ELSE '❌ category missing'
       END as category_status,
       CASE 
         WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'complaints' AND column_name = 'priority') THEN '✅ priority exists'
         ELSE '❌ priority missing'
       END as priority_status,
       CASE 
         WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'complaints' AND column_name = 'is_anonymous') THEN '✅ is_anonymous exists'
         ELSE '❌ is_anonymous missing'
       END as is_anonymous_status,
       CASE 
         WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'complaints' AND column_name = 'attachments') THEN '✅ attachments exists'
         ELSE '❌ attachments missing'
       END as attachments_status;

-- Check if suggest_department function exists
SELECT 'SUGGEST_DEPARTMENT FUNCTION' as info,
       CASE 
         WHEN EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'suggest_department') THEN '✅ Function exists'
         ELSE '❌ Function missing'
       END as function_status;