# Implementation Plan

- [x] 1. Enhance AuthContext with role management
  - Update AuthContext to include userRole state and role management functions
  - Add ensureUserRole function that calls the Supabase RPC as fallback
  - Implement proper error handling and retry logic for role queries
  - _Requirements: 1.2, 1.3, 5.1, 5.3_

- [x] 1.1 Add role state management to AuthContext
  - Add userRole state and roleLoading state to AuthContext
  - Update AuthContextType interface to include new role-related properties
  - _Requirements: 1.1, 5.4_

- [x] 1.2 Implement ensureUserRole function
  - Create ensureUserRole function that calls the ensure_user_role RPC
  - Add error handling and logging for role operations
  - _Requirements: 5.1, 5.3_

- [x] 1.3 Update role query logic with retry mechanism
  - Modify the role query to use retry logic with exponential backoff
  - Use maybeSingle() consistently to avoid 406 errors
  - _Requirements: 1.3, 5.3_

- [x] 2. Fix navigation logic in Index.tsx
  - Update the useEffect hook to handle null userRole cases properly
  - Implement fallback navigation to student dashboard when role is missing
  - Add proper loading states during role determination
  - _Requirements: 1.1, 1.4, 2.1, 2.2_

- [x] 2.1 Update navigation useEffect logic
  - Modify the useEffect to handle cases where userRole is null
  - Add fallback navigation to /student when role cannot be determined
  - _Requirements: 1.1, 2.1, 5.2_

- [x] 2.2 Add loading states and error handling
  - Show loading indicator while role is being determined
  - Add error boundary for navigation failures
  - _Requirements: 1.4, 5.4_

- [x] 3. Improve signIn function in AuthContext
  - Update signIn to ensure role exists before navigation
  - Remove direct navigation to "/" and let Index.tsx handle role-based routing
  - Add proper error handling for authentication failures
  - _Requirements: 1.1, 1.2, 1.4_

- [x] 3.1 Remove direct navigation from signIn
  - Remove navigate("/") call from signIn function
  - Let the Index.tsx component handle role-based navigation
  - _Requirements: 1.1, 2.2_

- [x] 3.2 Add role verification after successful login
  - Call ensureUserRole after successful authentication
  - Handle role creation failures gracefully
  - _Requirements: 1.2, 5.1_

- [x] 4. Add error recovery mechanisms
  - Implement toast notifications for authentication errors
  - Add manual navigation buttons as fallback
  - Create debugging utilities for development
  - _Requirements: 5.3, 5.4_

- [x] 4.1 Add error toast notifications
  - Show user-friendly error messages for authentication failures
  - Add specific messages for role-related issues
  - _Requirements: 5.3_

- [x] 4.2 Implement manual navigation fallback
  - Add navigation buttons when automatic routing fails
  - Provide clear instructions for users in error states
  - _Requirements: 5.2_

- [x] 5. Add comprehensive testing
  - Write unit tests for role management functions
  - Create integration tests for authentication flow
  - Add end-to-end tests for user login scenarios
  - _Requirements: All requirements validation_

- [x] 5.1 Write unit tests for AuthContext
  - Test ensureUserRole function with various scenarios
  - Test role query retry logic and error handling
  - _Requirements: 1.2, 1.3, 5.1_

- [x] 5.2 Create integration tests for navigation
  - Test complete login flow from authentication to dashboard
  - Test different user roles and navigation paths
  - _Requirements: 1.1, 2.1, 3.1, 4.1_