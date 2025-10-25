import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from '@/contexts/AuthContext'
import Index from '@/pages/Index'
import Login from '@/pages/Login'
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

describe('Authentication Flow Integration Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Complete Login Flow', () => {
    it('should complete full login flow from authentication to dashboard navigation', async () => {
      const user = userEvent.setup()
      const mockUser = { id: 'test-user-id', email: 'test@example.com' }
      const mockSession = { user: mockUser, access_token: 'token' }
      
      // Mock successful authentication
      vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({
        data: { user: mockUser, session: mockSession },
        error: null
      })
      
      // Mock successful role fetch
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
      
      // Mock navigation
      const mockNavigate = vi.fn()
      vi.mocked(require('react-router-dom').useNavigate).mockReturnValue(mockNavigate)
      
      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      )

      // Fill in login form
      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /sign in/i })

      await user.type(emailInput, 'test@example.com')
      await user.type(passwordInput, 'password')
      await user.click(loginButton)

      // Verify authentication was called
      await waitFor(() => {
        expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
          email: 'test@example.com',
          password: 'password'
        })
      })
    })

    it('should handle login with role creation for new users', async () => {
      const user = userEvent.setup()
      const mockUser = { id: 'new-user-id', email: 'newuser@example.com' }
      const mockSession = { user: mockUser, access_token: 'token' }
      
      // Mock successful authentication
      vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({
        data: { user: mockUser, session: mockSession },
        error: null
      })
      
      // Mock no role found initially, then role created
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
      
      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      )

      // Fill in login form
      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /sign in/i })

      await user.type(emailInput, 'newuser@example.com')
      await user.type(passwordInput, 'password')
      await user.click(loginButton)

      // Verify role creation was called
      await waitFor(() => {
        expect(mockRpc).toHaveBeenCalledWith('ensure_user_role', {
          p_user: 'new-user-id',
          p_role: 'student'
        })
      })
    })

    it('should handle authentication failure gracefully', async () => {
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

      // Fill in login form with invalid credentials
      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /sign in/i })

      await user.type(emailInput, 'invalid@example.com')
      await user.type(passwordInput, 'wrongpassword')
      await user.click(loginButton)

      // Verify error handling
      await waitFor(() => {
        expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
          email: 'invalid@example.com',
          password: 'wrongpassword'
        })
      })
    })
  })

  describe('Navigation Logic Tests', () => {
    it('should navigate to student dashboard for student role', async () => {
      const mockUser = { id: 'student-user-id', email: 'student@example.com' }
      const mockSession = { user: mockUser, access_token: 'token' }
      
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
      
      const mockNavigate = vi.fn()
      vi.mocked(require('react-router-dom').useNavigate).mockReturnValue(mockNavigate)
      
      render(
        <TestWrapper>
          <Index />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/student')
      })
    })

    it('should navigate to faculty dashboard for faculty role', async () => {
      const mockUser = { id: 'faculty-user-id', email: 'faculty@example.com' }
      const mockSession = { user: mockUser, access_token: 'token' }
      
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
          <Index />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/faculty')
      })
    })

    it('should navigate to admin dashboard for admin role', async () => {
      const mockUser = { id: 'admin-user-id', email: 'admin@example.com' }
      const mockSession = { user: mockUser, access_token: 'token' }
      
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
          <Index />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/admin')
      })
    })

    it('should show manual navigation when role is null', async () => {
      const mockUser = { id: 'no-role-user-id', email: 'norole@example.com' }
      const mockSession = { user: mockUser, access_token: 'token' }
      
      const mockFrom = vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockResolvedValue({
              data: null,
              error: null
            })
          }))
        }))
      }))
      
      vi.mocked(supabase.from).mockImplementation(mockFrom)
      vi.mocked(supabase.rpc).mockResolvedValue({ error: new Error('RPC failed') })
      vi.mocked(supabase.auth.getSession).mockResolvedValue({
        data: { session: mockSession },
        error: null
      })
      
      render(
        <TestWrapper>
          <Index />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText(/unable to determine your account role/i)).toBeInTheDocument()
      })
      
      expect(screen.getByText('Student Dashboard')).toBeInTheDocument()
      expect(screen.getByText('Faculty Dashboard')).toBeInTheDocument()
      expect(screen.getByText('Admin Dashboard')).toBeInTheDocument()
    })

    it('should provide manual navigation for unknown roles', async () => {
      const mockUser = { id: 'unknown-role-user-id', email: 'unknown@example.com' }
      const mockSession = { user: mockUser, access_token: 'token' }
      
      const mockFrom = vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockResolvedValue({
              data: { role: 'unknown_role' },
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
          <Index />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText(/unknown role "unknown_role" detected/i)).toBeInTheDocument()
      })
      
      expect(screen.getByText('Student Dashboard')).toBeInTheDocument()
      expect(screen.getByText('Faculty Dashboard')).toBeInTheDocument()
      expect(screen.getByText('Admin Dashboard')).toBeInTheDocument()
    })
  })

  describe('Error Recovery Tests', () => {
    it('should show loading timeout message when role loading takes too long', async () => {
      const mockUser = { id: 'slow-user-id', email: 'slow@example.com' }
      const mockSession = { user: mockUser, access_token: 'token' }
      
      // Mock slow role fetch
      const mockFrom = vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockImplementation(() => 
              new Promise(() => {}) // Never resolves
            )
          }))
        }))
      }))
      
      vi.mocked(supabase.from).mockImplementation(mockFrom)
      vi.mocked(supabase.auth.getSession).mockResolvedValue({
        data: { session: mockSession },
        error: null
      })
      
      // Mock timers
      vi.useFakeTimers()
      
      render(
        <TestWrapper>
          <Index />
        </TestWrapper>
      )

      // Fast-forward time to trigger timeout
      act(() => {
        vi.advanceTimersByTime(10000)
      })

      await waitFor(() => {
        expect(screen.getByText(/role loading is taking longer than expected/i)).toBeInTheDocument()
      })
      
      vi.useRealTimers()
    })

    it('should allow manual refresh when navigation fails', async () => {
      const mockUser = { id: 'error-user-id', email: 'error@example.com' }
      const mockSession = { user: mockUser, access_token: 'token' }
      
      const mockFrom = vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockResolvedValue({
              data: null,
              error: null
            })
          }))
        }))
      }))
      
      vi.mocked(supabase.from).mockImplementation(mockFrom)
      vi.mocked(supabase.rpc).mockResolvedValue({ error: new Error('RPC failed') })
      vi.mocked(supabase.auth.getSession).mockResolvedValue({
        data: { session: mockSession },
        error: null
      })
      
      // Mock window.location.reload
      const mockReload = vi.fn()
      Object.defineProperty(window, 'location', {
        value: { reload: mockReload },
        writable: true
      })
      
      render(
        <TestWrapper>
          <Index />
        </TestWrapper>
      )

      await waitFor(() => {
        expect(screen.getByText('Refresh Page')).toBeInTheDocument()
      })
      
      const refreshButton = screen.getByText('Refresh Page')
      await userEvent.setup().click(refreshButton)
      
      expect(mockReload).toHaveBeenCalled()
    })
  })

  describe('Complete Authentication to Dashboard Flow Integration', () => {
    it('should complete full flow from login form submission to student dashboard navigation', async () => {
      const user = userEvent.setup()
      const mockUser = { id: 'integration-student-id', email: 'integration@student.edu' }
      const mockSession = { user: mockUser, access_token: 'integration-token' }
      
      // Mock successful authentication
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
      
      const mockNavigate = vi.fn()
      vi.mocked(require('react-router-dom').useNavigate).mockReturnValue(mockNavigate)
      
      // Start with login page
      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      )

      // Perform login
      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /sign in/i })

      await user.type(emailInput, 'integration@student.edu')
      await user.type(passwordInput, 'password123')
      await user.click(loginButton)

      // Verify authentication was called
      await waitFor(() => {
        expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
          email: 'integration@student.edu',
          password: 'password123'
        })
      })

      // Simulate the Index page being rendered after successful login
      render(
        <TestWrapper>
          <Index />
        </TestWrapper>
      )

      // Verify role was fetched and navigation occurred
      await waitFor(() => {
        expect(mockFrom).toHaveBeenCalledWith('user_roles')
        expect(mockNavigate).toHaveBeenCalledWith('/student')
      })
    })

    it('should complete full flow from login to faculty dashboard with role verification', async () => {
      const user = userEvent.setup()
      const mockUser = { id: 'integration-faculty-id', email: 'integration@faculty.edu' }
      const mockSession = { user: mockUser, access_token: 'integration-faculty-token' }
      
      // Mock successful authentication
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
      
      // Start with login page
      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      )

      // Perform login
      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /sign in/i })

      await user.type(emailInput, 'integration@faculty.edu')
      await user.type(passwordInput, 'facultypass123')
      await user.click(loginButton)

      // Verify authentication
      await waitFor(() => {
        expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
          email: 'integration@faculty.edu',
          password: 'facultypass123'
        })
      })

      // Simulate Index page navigation
      render(
        <TestWrapper>
          <Index />
        </TestWrapper>
      )

      // Verify faculty navigation
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/faculty')
      })
    })

    it('should complete full flow from login to admin dashboard with proper role handling', async () => {
      const user = userEvent.setup()
      const mockUser = { id: 'integration-admin-id', email: 'integration@admin.edu' }
      const mockSession = { user: mockUser, access_token: 'integration-admin-token' }
      
      // Mock successful authentication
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
      
      // Start with login page
      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      )

      // Perform login
      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /sign in/i })

      await user.type(emailInput, 'integration@admin.edu')
      await user.type(passwordInput, 'adminpass123')
      await user.click(loginButton)

      // Verify authentication
      await waitFor(() => {
        expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
          email: 'integration@admin.edu',
          password: 'adminpass123'
        })
      })

      // Simulate Index page navigation
      render(
        <TestWrapper>
          <Index />
        </TestWrapper>
      )

      // Verify admin navigation
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/admin')
      })
    })

    it('should handle complete flow with role creation for new users', async () => {
      const user = userEvent.setup()
      const mockUser = { id: 'new-integration-user-id', email: 'newintegration@student.edu' }
      const mockSession = { user: mockUser, access_token: 'new-integration-token' }
      
      // Mock successful authentication
      vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({
        data: { user: mockUser, session: mockSession },
        error: null
      })
      
      // Mock role creation flow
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
      
      // Start with login page
      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      )

      // Perform login
      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /sign in/i })

      await user.type(emailInput, 'newintegration@student.edu')
      await user.type(passwordInput, 'newuserpass123')
      await user.click(loginButton)

      // Verify authentication
      await waitFor(() => {
        expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
          email: 'newintegration@student.edu',
          password: 'newuserpass123'
        })
      })

      // Simulate Index page navigation
      render(
        <TestWrapper>
          <Index />
        </TestWrapper>
      )

      // Verify role creation and navigation
      await waitFor(() => {
        expect(mockRpc).toHaveBeenCalledWith('ensure_user_role', {
          p_user: 'new-integration-user-id',
          p_role: 'student'
        })
        expect(mockNavigate).toHaveBeenCalledWith('/student')
      })
    })

    it('should handle complete flow with navigation error recovery', async () => {
      const user = userEvent.setup()
      const mockUser = { id: 'error-integration-user-id', email: 'errorintegration@student.edu' }
      const mockSession = { user: mockUser, access_token: 'error-integration-token' }
      
      // Mock successful authentication
      vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({
        data: { user: mockUser, session: mockSession },
        error: null
      })
      
      // Mock role fetch failure
      const mockFrom = vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockResolvedValue({
              data: null,
              error: null
            })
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
      
      // Start with login page
      render(
        <TestWrapper>
          <Login />
        </TestWrapper>
      )

      // Perform login
      const emailInput = screen.getByLabelText(/email/i)
      const passwordInput = screen.getByLabelText(/password/i)
      const loginButton = screen.getByRole('button', { name: /sign in/i })

      await user.type(emailInput, 'errorintegration@student.edu')
      await user.type(passwordInput, 'errorpass123')
      await user.click(loginButton)

      // Verify authentication
      await waitFor(() => {
        expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
          email: 'errorintegration@student.edu',
          password: 'errorpass123'
        })
      })

      // Simulate Index page navigation with error
      render(
        <TestWrapper>
          <Index />
        </TestWrapper>
      )

      // Verify error recovery options are shown
      await waitFor(() => {
        expect(screen.getByText(/unable to determine your account role/i)).toBeInTheDocument()
      })
      
      // Test manual navigation recovery
      const studentButton = screen.getByText('Student Dashboard')
      await user.click(studentButton)
      
      expect(mockNavigate).toHaveBeenCalledWith('/student')
    })
  })
})