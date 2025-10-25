# Design Document

## Overview

The authentication routing fix addresses the issue where users remain on the home page after successful login instead of being redirected to their role-specific dashboards. The solution involves improving the role lookup mechanism, implementing fallback strategies, and ensuring reliable navigation logic.

## Architecture

The fix involves three main components working together:

1. **Enhanced AuthContext**: Improved authentication flow with better error handling
2. **Role Management Service**: Robust role lookup and creation mechanisms  
3. **Navigation Controller**: Reliable routing logic with fallback strategies

```mermaid
graph TD
    A[User Signs In] --> B[AuthContext.signIn]
    B --> C[Supabase Authentication]
    C --> D{Auth Success?}
    D -->|No| E[Show Error]
    D -->|Yes| F[Fetch User Role]
    F --> G{Role Exists?}
    G -->|Yes| H[Navigate to Dashboard]
    G -->|No| I[Create Default Role]
    I --> J[Navigate to Student Dashboard]
    H --> K[Student Dashboard]
    H --> L[Faculty Dashboard] 
    H --> M[Admin Dashboard]
```

## Components and Interfaces

### 1. Enhanced AuthContext

**Purpose**: Manage authentication state and coordinate role-based navigation

**Key Changes**:
- Add role creation fallback mechanism
- Implement retry logic for role queries
- Improve error handling and logging
- Add loading states for better UX

**Interface**:
```typescript
interface AuthContextType {
  user: User | null;
  session: Session | null;
  userRole: string | null;
  loading: boolean;
  roleLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, name: string, role: string, department?: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  ensureUserRole: () => Promise<void>;
}
```

### 2. Role Management Service

**Purpose**: Handle user role operations with robust error handling

**Key Functions**:
- `getUserRole(userId: string)`: Fetch user role with retry logic
- `createDefaultRole(userId: string)`: Create default student role
- `ensureUserRole(userId: string)`: Ensure user has a role, create if missing

**Implementation Strategy**:
- Use `.maybeSingle()` to avoid 406 errors
- Implement exponential backoff for retries
- Call the `ensure_user_role` RPC function as fallback
- Log all role operations for debugging

### 3. Navigation Controller

**Purpose**: Handle role-based navigation with fallback mechanisms

**Key Features**:
- Immediate navigation after role determination
- Fallback to student dashboard if role is unclear
- Loading states during navigation
- Error boundary for navigation failures

**Navigation Logic**:
```typescript
const navigateBasedOnRole = (role: string | null) => {
  switch (role) {
    case 'student':
      navigate('/student');
      break;
    case 'faculty':
      navigate('/faculty');
      break;
    case 'admin':
      navigate('/admin');
      break;
    default:
      // Fallback to student dashboard
      navigate('/student');
  }
};
```

## Data Models

### User Role Query Response
```typescript
interface UserRoleResponse {
  role: 'student' | 'faculty' | 'admin';
}

interface RoleQueryResult {
  data: UserRoleResponse | null;
  error: Error | null;
  loading: boolean;
}
```

### Authentication State
```typescript
interface AuthState {
  user: User | null;
  session: Session | null;
  userRole: string | null;
  loading: boolean;
  roleLoading: boolean;
  navigationComplete: boolean;
}
```

## Error Handling

### 1. Role Query Failures
- **Strategy**: Retry with exponential backoff (max 3 attempts)
- **Fallback**: Call `ensure_user_role` RPC function
- **Ultimate Fallback**: Navigate to student dashboard

### 2. Navigation Failures
- **Strategy**: Log error and retry navigation once
- **Fallback**: Show error toast and allow manual navigation
- **Recovery**: Provide navigation buttons in error state

### 3. Database Connection Issues
- **Strategy**: Show loading state with timeout (10 seconds)
- **Fallback**: Allow offline mode with cached role
- **Recovery**: Retry connection on user action

## Testing Strategy

### 1. Unit Tests
- Test role lookup with various database states
- Test navigation logic with different role values
- Test error handling and fallback mechanisms
- Test RPC function calls and responses

### 2. Integration Tests
- Test complete authentication flow from login to dashboard
- Test role creation for new users
- Test navigation with existing users
- Test error scenarios and recovery

### 3. End-to-End Tests
- Test user login and automatic redirection
- Test different user roles and their respective dashboards
- Test error states and user recovery paths
- Test performance under various network conditions

## Implementation Phases

### Phase 1: Core Role Management
- Enhance role query logic in AuthContext
- Implement `ensureUserRole` function
- Add proper error handling and logging

### Phase 2: Navigation Improvements
- Update Index.tsx navigation logic
- Add loading states and error boundaries
- Implement fallback navigation strategies

### Phase 3: User Experience Enhancements
- Add loading indicators during authentication
- Implement error recovery mechanisms
- Add debugging tools for development

### Phase 4: Testing and Validation
- Comprehensive testing of all scenarios
- Performance optimization
- Documentation and deployment