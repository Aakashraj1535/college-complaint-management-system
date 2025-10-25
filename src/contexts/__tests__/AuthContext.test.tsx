import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, waitFor, act } from '@testing-library/react'
import { AuthProvider, useAuth } from '../AuthContext'
import { supabase } from '@/integrations/supabase/client'
import { toast } from '@/hooks/use-toast'

// Test component to access AuthContext
const TestComponent = () => {
  const { user, userRole, roleLoading, signIn, ensureUserRole, loading } = useAuth()
  
  return (
    <div>
      <div data-testid="user">{user?.id || 'null'}</div>
      <div data-testid="userRole">{userRole || 'null'}</div>
      <div data-testid="roleLoading">{roleLoading.toString()}</div>
      <div data-testid="loading">{loading.toString()}</div>
      <button onClick={() => signIn('test@example.com', 'password')} data-testid="signIn">
        Sign In
      </button>
      <button onClick={() => ensureUserRole()} data-testid="ensureUserRole">
        Ensure User Role
      </button>
    </div>
  )
}

describe('AuthContext', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  describe('Role Management Functions', () => {
    it('should fetch user role successfully', async () => {
      const mockUser = { id: 'test-user-id', email: 'test@example.com' }
      const mockSession = { user: mockUser, access_token: 'token' }
      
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
      
      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.getByTestId('userRole')).toHaveTextContent('student')
      })
    })

    it('should handle role fetch failure with retry logic', async () => {
      const mockUser = { id: 'test-user-id', email: 'test@example.com' }
      const mockSession = { user: mockUser, access_token: 'token' }
      
      // Mock failed role fetch that succeeds on retry
      let callCount = 0
      const mockFrom = vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockImplementation(() => {
              callCount++
              if (callCount === 1) {
                return Promise.reject(new Error('Network error'))
              }
              return Promise.resolve({
                data: { role: 'student' },
                error: null
              })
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
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.getByTestId('userRole')).toHaveTextContent('student')
      }, { timeout: 5000 })
      
      expect(callCount).toBe(2) // Should retry once
    })

    it('should call ensureUserRole RPC when no role is found', async () => {
      const mockUser = { id: 'test-user-id', email: 'test@example.com' }
      const mockSession = { user: mockUser, access_token: 'token' }
      
      // Mock no role found initially, then role found after RPC call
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
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(mockRpc).toHaveBeenCalledWith('ensure_user_role', {
          p_user: 'test-user-id',
          p_role: 'student'
        })
      })
      
      await waitFor(() => {
        expect(screen.getByTestId('userRole')).toHaveTextContent('student')
      })
    })

    it('should handle ensureUserRole RPC failure gracefully', async () => {
      const mockUser = { id: 'test-user-id', email: 'test@example.com' }
      const mockSession = { user: mockUser, access_token: 'token' }
      
      const mockFrom = vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockResolvedValue({ data: null, error: null })
          }))
        }))
      }))
      
      const mockRpc = vi.fn().mockResolvedValue({
        error: new Error('RPC failed')
      })
      
      vi.mocked(supabase.from).mockImplementation(mockFrom)
      vi.mocked(supabase.rpc).mockImplementation(mockRpc)
      vi.mocked(supabase.auth.getSession).mockResolvedValue({
        data: { session: mockSession },
        error: null
      })
      
      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(mockRpc).toHaveBeenCalled()
      })
      
      await waitFor(() => {
        expect(toast).toHaveBeenCalledWith(
          expect.objectContaining({
            title: "Role Setup Warning",
            variant: "destructive"
          })
        )
      })
    })

    it('should handle manual ensureUserRole call', async () => {
      const mockUser = { id: 'test-user-id', email: 'test@example.com' }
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
      
      const mockRpc = vi.fn().mockResolvedValue({ error: null })
      
      vi.mocked(supabase.from).mockImplementation(mockFrom)
      vi.mocked(supabase.rpc).mockImplementation(mockRpc)
      vi.mocked(supabase.auth.getSession).mockResolvedValue({
        data: { session: mockSession },
        error: null
      })
      
      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      )

      // Wait for initial load
      await waitFor(() => {
        expect(screen.getByTestId('loading')).toHaveTextContent('false')
      })

      // Manually call ensureUserRole
      act(() => {
        screen.getByTestId('ensureUserRole').click()
      })

      await waitFor(() => {
        expect(mockRpc).toHaveBeenCalledWith('ensure_user_role', {
          p_user: 'test-user-id',
          p_role: 'student'
        })
      })
    })

    it('should handle ensureUserRole when no session exists', async () => {
      vi.mocked(supabase.auth.getSession).mockResolvedValue({
        data: { session: null },
        error: null
      })
      
      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      )

      // Wait for initial load
      await waitFor(() => {
        expect(screen.getByTestId('loading')).toHaveTextContent('false')
      })

      // Manually call ensureUserRole when no user is logged in
      act(() => {
        screen.getByTestId('ensureUserRole').click()
      })

      await waitFor(() => {
        expect(toast).toHaveBeenCalledWith(
          expect.objectContaining({
            title: "Authentication Issue",
            description: "Unable to verify your identity. Please sign in again.",
            variant: "destructive"
          })
        )
      })
    })

    it('should handle maximum retry attempts exceeded', async () => {
      const mockUser = { id: 'test-user-id', email: 'test@example.com' }
      const mockSession = { user: mockUser, access_token: 'token' }
      
      // Mock consistent failure for all retry attempts
      const mockFrom = vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockRejectedValue(new Error('Persistent network error'))
          }))
        }))
      }))
      
      vi.mocked(supabase.from).mockImplementation(mockFrom)
      vi.mocked(supabase.auth.getSession).mockResolvedValue({
        data: { session: mockSession },
        error: null
      })
      
      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(toast).toHaveBeenCalledWith(
          expect.objectContaining({
            title: "Role Loading Failed",
            description: "Unable to load your account role after multiple attempts. Please try refreshing the page.",
            variant: "destructive"
          })
        )
      }, { timeout: 10000 })
    })

    it('should handle role fetch with exponential backoff timing', async () => {
      const mockUser = { id: 'test-user-id', email: 'test@example.com' }
      const mockSession = { user: mockUser, access_token: 'token' }
      
      let callCount = 0
      const callTimes: number[] = []
      
      const mockFrom = vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockImplementation(() => {
              callTimes.push(Date.now())
              callCount++
              if (callCount <= 2) {
                return Promise.reject(new Error('Temporary network error'))
              }
              return Promise.resolve({
                data: { role: 'student' },
                error: null
              })
            })
          }))
        }))
      }))
      
      vi.mocked(supabase.from).mockImplementation(mockFrom)
      vi.mocked(supabase.auth.getSession).mockResolvedValue({
        data: { session: mockSession },
        error: null
      })
      
      const startTime = Date.now()
      
      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.getByTestId('userRole')).toHaveTextContent('student')
      }, { timeout: 10000 })
      
      expect(callCount).toBe(3) // Initial call + 2 retries
      
      // Verify exponential backoff timing (allowing for some variance)
      if (callTimes.length >= 2) {
        const firstRetryDelay = callTimes[1] - callTimes[0]
        expect(firstRetryDelay).toBeGreaterThanOrEqual(900) // ~1000ms with some tolerance
      }
    })
  })

  describe('Authentication Flow', () => {
    it('should handle successful sign in', async () => {
      const mockUser = { id: 'test-user-id', email: 'test@example.com' }
      
      vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({
        data: { user: mockUser, session: { user: mockUser, access_token: 'token' } },
        error: null
      })
      
      vi.mocked(supabase.auth.getSession).mockResolvedValue({
        data: { session: { user: mockUser, access_token: 'token' } },
        error: null
      })
      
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
      
      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      )

      act(() => {
        screen.getByTestId('signIn').click()
      })

      await waitFor(() => {
        expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
          email: 'test@example.com',
          password: 'password'
        })
      })
      
      await waitFor(() => {
        expect(toast).toHaveBeenCalledWith(
          expect.objectContaining({
            title: "Welcome back!",
            description: "Successfully signed in. Redirecting to your dashboard..."
          })
        )
      })
    })

    it('should handle sign in failure with user-friendly error messages', async () => {
      vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({
        data: { user: null, session: null },
        error: new Error('Invalid login credentials')
      })
      
      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      )

      act(() => {
        screen.getByTestId('signIn').click()
      })

      await waitFor(() => {
        expect(toast).toHaveBeenCalledWith(
          expect.objectContaining({
            title: "Login Failed",
            description: "The email or password you entered is incorrect.",
            variant: "destructive"
          })
        )
      })
    })

    it('should handle network errors during sign in', async () => {
      vi.mocked(supabase.auth.signInWithPassword).mockResolvedValue({
        data: { user: null, session: null },
        error: new Error('Network error occurred')
      })
      
      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      )

      act(() => {
        screen.getByTestId('signIn').click()
      })

      await waitFor(() => {
        expect(toast).toHaveBeenCalledWith(
          expect.objectContaining({
            title: "Connection Error",
            description: "Unable to connect to the server. Please check your internet connection.",
            variant: "destructive"
          })
        )
      })
    })
  })

  describe('Loading States', () => {
    it('should show loading state during authentication', async () => {
      vi.mocked(supabase.auth.getSession).mockImplementation(() => 
        new Promise(resolve => {
          setTimeout(() => resolve({
            data: { session: null },
            error: null
          }), 100)
        })
      )
      
      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      )

      expect(screen.getByTestId('loading')).toHaveTextContent('true')
      
      await waitFor(() => {
        expect(screen.getByTestId('loading')).toHaveTextContent('false')
      })
    })

    it('should show role loading state during role fetch', async () => {
      const mockUser = { id: 'test-user-id', email: 'test@example.com' }
      const mockSession = { user: mockUser, access_token: 'token' }
      
      vi.mocked(supabase.auth.getSession).mockResolvedValue({
        data: { session: mockSession },
        error: null
      })
      
      const mockFrom = vi.fn(() => ({
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: vi.fn().mockImplementation(() => 
              new Promise(resolve => {
                setTimeout(() => resolve({
                  data: { role: 'student' },
                  error: null
                }), 100)
              })
            )
          }))
        }))
      }))
      
      vi.mocked(supabase.from).mockImplementation(mockFrom)
      
      render(
        <AuthProvider>
          <TestComponent />
        </AuthProvider>
      )

      await waitFor(() => {
        expect(screen.getByTestId('roleLoading')).toHaveTextContent('true')
      })
      
      await waitFor(() => {
        expect(screen.getByTestId('roleLoading')).toHaveTextContent('false')
      })
    })
  })
})