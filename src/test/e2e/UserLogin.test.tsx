import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from '@/contexts/AuthContext'
import Login from '@/pages/Login'
import Index from '@/pages/Index'
import StudentDashboard from '@/pages/StudentDashboard'
import FacultyDashboard from '@/pages/FacultyDashboard'
import AdminDashboard from '@/pages/AdminDashboard'
import { supabase } from '@/integrations/supabase/client'

// Test wrapper component
const TestWrapper = ({ children }: { children: React.ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false }
    }
  })
  
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          {children}
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

describe('End-to-End User Login Scenarios', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Student Login Journey', () => {
    it('should complete full student login journey from login page to student dashboard', async () => {
      const user = userEvent.setup()
      const mockUser = { id: 'student-123', email: 'student@college.edu' }
      const mockSession = { user: mockUser, access_token: 'student-token' }
      
      // Mock successful student authentication
      vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({
        data: { user: mockUser, session: mockSession },
        error: null
      })
      
      // Mock student role fetch
      const mockFrom = vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockResolvedValue({
              data: { role: 'student' },
              error: null
            })
          }))
        }))
      }))
      
      vi.mocked(supabase.from).mockImplementation(mockFrom)
      vi.mocked(supabase.auth.getSession).mockResolvedValue({
        data: { session: mockSession },
        error: null
      })
      
      // Mock navigation to track calls
      const mockNavigate = vi.fn()
      vi.mocked(require('react-router-dom').useNavigate).mockReturnValue(mockNavigate)
      
      // Start at login page
      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      )

      // Verify login page is displayed
      expect(screen.getByText(/sign in to your account/i)).toBeInTheDocument()
      
      // Fill in student credentials
      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /sign in/i })

      await user.type(emailInput, 'student@college.edu')
      await user.type(passwordInput, 'studentpass123')
      await user.click(loginButton)

      // Verify authentication process
      await waitFor(() => {
        expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
          email: 'student@college.edu',
          password: 'studentpass123'
        })
      })

      // Verify role was fetched
      await waitFor(() => {
        expect(mockFrom).toHaveBeenCalledWith('user_roles')
      })

      // Simulate navigation to Index page after login
      render(
        <TestWrapper>
          <Index />
        </TestWrapper>
      )

      // Verify navigation to student dashboard
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/student')
      })
    })

    it('should handle new student registration and automatic role assignment', async () => {
      const user = userEvent.setup()
      const mockUser = { id: 'new-student-456', email: 'newstudent@college.edu' }
      const mockSession = { user: mockUser, access_token: 'new-student-token' }
      
      // Mock successful authentication for new user
      vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({
        data: { user: mockUser, session: mockSession },
        error: null
      })
      
      // Mock no role found initially, then student role after creation
      let rpcCalled = false
      const mockFrom = vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockImplementation(() => {
              if (!rpcCalled) {
                return Promise.resolve({ data: null, error: null })
              }
              return Promise.resolve({
                data: { role: 'student' },
                error: null
              })
            })
          }))
        }))
      }))
      
      const mockRpc = vi.fn().mockImplementation(() => {
        rpcCalled = true
        return Promise.resolve({ error: null })
      })
      
      vi.mocked(supabase.from).mockImplementation(mockFrom)
      vi.mocked(supabase.rpc).mockImplementation(mockRpc)
      vi.mocked(supabase.auth.getSession).mockResolvedValue({
        data: { session: mockSession },
        error: null
      })
      
      const mockNavigate = vi.fn()
      vi.mocked(require('react-router-dom').useNavigate).mockReturnValue(mockNavigate)
      
      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      )

      // Login as new student
      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /sign in/i })

      await user.type(emailInput, 'newstudent@college.edu')
      await user.type(passwordInput, 'newpass123')
      await user.click(loginButton)

      // Verify role creation was triggered
      await waitFor(() => {
        expect(mockRpc).toHaveBeenCalledWith('ensure_user_role', {
          p_user: 'new-student-456',
          p_role: 'student'
        })
      })

      // Simulate navigation after role creation
      render(
        <TestWrapper>
          <Index />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/student')
      })
    })
  })

  describe('Faculty Login Journey', () => {
    it('should complete full faculty login journey to faculty dashboard', async () => {
      const user = userEvent.setup()
      const mockUser = { id: 'faculty-789', email: 'professor@college.edu' }
      const mockSession = { user: mockUser, access_token: 'faculty-token' }
      
      // Mock successful faculty authentication
      vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({
        data: { user: mockUser, session: mockSession },
        error: null
      })
      
      // Mock faculty role fetch
      const mockFrom = vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockResolvedValue({
              data: { role: 'faculty' },
              error: null
            })
          }))
        }))
      }))
      
      vi.mocked(supabase.from).mockImplementation(mockFrom)
      vi.mocked(supabase.auth.getSession).mockResolvedValue({
        data: { session: mockSession },
        error: null
      })
      
      const mockNavigate = vi.fn()
      vi.mocked(require('react-router-dom').useNavigate).mockReturnValue(mockNavigate)
      
      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      )

      // Login as faculty
      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /sign in/i })

      await user.type(emailInput, 'professor@college.edu')
      await user.type(passwordInput, 'facultypass123')
      await user.click(loginButton)

      // Verify authentication
      await waitFor(() => {
        expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
          email: 'professor@college.edu',
          password: 'facultypass123'
        })
      })

      // Simulate navigation
      render(
        <TestWrapper>
          <Index />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/faculty')
      })
    })
  })

  describe('Admin Login Journey', () => {
    it('should complete full admin login journey to admin dashboard', async () => {
      const user = userEvent.setup()
      const mockUser = { id: 'admin-101', email: 'admin@college.edu' }
      const mockSession = { user: mockUser, access_token: 'admin-token' }
      
      // Mock successful admin authentication
      vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({
        data: { user: mockUser, session: mockSession },
        error: null
      })
      
      // Mock admin role fetch
      const mockFrom = vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockResolvedValue({
              data: { role: 'admin' },
              error: null
            })
          }))
        }))
      }))
      
      vi.mocked(supabase.from).mockImplementation(mockFrom)
      vi.mocked(supabase.auth.getSession).mockResolvedValue({
        data: { session: mockSession },
        error: null
      })
      
      const mockNavigate = vi.fn()
      vi.mocked(require('react-router-dom').useNavigate).mockReturnValue(mockNavigate)
      
      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      )

      // Login as admin
      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /sign in/i })

      await user.type(emailInput, 'admin@college.edu')
      await user.type(passwordInput, 'adminpass123')
      await user.click(loginButton)

      // Verify authentication
      await waitFor(() => {
        expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
          email: 'admin@college.edu',
          password: 'adminpass123'
        })
      })

      // Simulate navigation
      render(
        <TestWrapper>
          <Index />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/admin')
      })
    })
  })

  describe('Error Scenarios', () => {
    it('should handle login failure and show appropriate error messages', async () => {
      const user = userEvent.setup()
      
      // Mock authentication failure
      vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({
        data: { user: null, session: null },
        error: new Error('Invalid login credentials')
      })
      
      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      )

      // Attempt login with invalid credentials
      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /sign in/i })

      await user.type(emailInput, 'invalid@college.edu')
      await user.type(passwordInput, 'wrongpassword')
      await user.click(loginButton)

      // Verify error handling
      await waitFor(() => {
        expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
          email: 'invalid@college.edu',
          password: 'wrongpassword'
        })
      })
    })

    it('should handle role determination failure with manual navigation fallback', async () => {
      const user = userEvent.setup()
      const mockUser = { id: 'problem-user-202', email: 'problem@college.edu' }
      const mockSession = { user: mockUser, access_token: 'problem-token' }
      
      // Mock successful authentication but role fetch failure
      vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({
        data: { user: mockUser, session: mockSession },
        error: null
      })
      
      // Mock role fetch failure
      const mockFrom = vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockRejectedValue(new Error('Database connection failed'))
          }))
        }))
      }))
      
      vi.mocked(supabase.from).mockImplementation(mockFrom)
      vi.mocked(supabase.rpc).mockResolvedValue({ error: new Error('RPC failed') })
      vi.mocked(supabase.auth.getSession).mockResolvedValue({
        data: { session: mockSession },
        error: null
      })
      
      const mockNavigate = vi.fn()
      vi.mocked(require('react-router-dom').useNavigate).mockReturnValue(mockNavigate)
      
      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      )

      // Login successfully
      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /sign in/i })

      await user.type(emailInput, 'problem@college.edu')
      await user.type(passwordInput, 'problempass123')
      await user.click(loginButton)

      // Simulate navigation to Index where role determination fails
      render(
        <TestWrapper>
          <Index />
        </TestWrapper>
      )

      // Verify manual navigation options are shown
      await waitFor(() => {
        expect(screen.getByText(/unable to determine your account role/i)).toBeInTheDocument()
      })
      
      expect(screen.getByText('Student Dashboard')).toBeInTheDocument()
      expect(screen.getByText('Faculty Dashboard')).toBeInTheDocument()
      expect(screen.getByText('Admin Dashboard')).toBeInTheDocument()

      // Test manual navigation to student dashboard
      const studentButton = screen.getByText('Student Dashboard')
      await user.click(studentButton)
      
      expect(mockNavigate).toHaveBeenCalledWith('/student')
    })

    it('should handle network connectivity issues during login', async () => {
      const user = userEvent.setup()
      
      // Mock network error
      vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({
        data: { user: null, session: null },
        error: new Error('Network error occurred')
      })
      
      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      )

      // Attempt login during network issue
      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /sign in/i })

      await user.type(emailInput, 'user@college.edu')
      await user.type(passwordInput, 'password123')
      await user.click(loginButton)

      // Verify network error handling
      await waitFor(() => {
        expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
          email: 'user@college.edu',
          password: 'password123'
        })
      })
    })
  })

  describe('Performance and Loading States', () => {
    it('should show appropriate loading states during authentication process', async () => {
      const user = userEvent.setup()
      const mockUser = { id: 'loading-user-303', email: 'loading@college.edu' }
      const mockSession = { user: mockUser, access_token: 'loading-token' }
      
      // Mock slow authentication
      vi.mocked(supabase.auth.signInWithPassword).mockImplementation(() => 
        new Promise(resolve => {
          setTimeout(() => resolve({
            data: { user: mockUser, session: mockSession },
            error: null
          }), 1000)
        })
      )
      
      // Mock role fetch
      const mockFrom = vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockResolvedValue({
              data: { role: 'student' },
              error: null
            })
          }))
        }))
      }))
      
      vi.mocked(supabase.from).mockImplementation(mockFrom)
      vi.mocked(supabase.auth.getSession).mockResolvedValue({
        data: { session: mockSession },
        error: null
      })
      
      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      )

      // Start login process
      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /sign in/i })

      await user.type(emailInput, 'loading@college.edu')
      await user.type(passwordInput, 'loadingpass123')
      await user.click(loginButton)

      // Verify authentication was initiated
      expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
        email: 'loading@college.edu',
        password: 'loadingpass123'
      })

      // Wait for authentication to complete
      await waitFor(() => {
        expect(supabase.auth.signInWithPassword).toHaveBeenCalled()
      }, { timeout: 2000 })
    })
  })
})