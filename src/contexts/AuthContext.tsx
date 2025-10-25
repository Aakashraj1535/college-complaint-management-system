import { createContext, useContext, useEffect, useState } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useNavigate } from "react-router-dom";
import { toast } from "@/hooks/use-toast";

interface AuthContextType {
  user: User | null;
  session: Session | null;
  userRole: string | null;
  roleLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>;
  signUp: (email: string, password: string, name: string, role: string, department?: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  ensureUserRole: () => Promise<void>;
  loading: boolean;
  retryRoleLoading: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [roleLoading, setRoleLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // Global timeout to prevent infinite loading
  useEffect(() => {
    const globalTimeout = setTimeout(() => {
      if (loading || roleLoading) {
        console.warn("Global timeout reached, forcing loading to complete");
        setLoading(false);
        setRoleLoading(false);
        if (user && !userRole) {
          setUserRole('student'); // Default fallback role
        }
      }
    }, 15000); // 15 second global timeout

    return () => clearTimeout(globalTimeout);
  }, [loading, roleLoading, user, userRole]);

  // Helper function to handle role fetching with timeout and fallback
  const handleRoleFetching = async (userId: string) => {
    try {
      setRoleLoading(true);
      
      // Add timeout to prevent infinite loading
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Role fetching timeout')), 10000); // 10 second timeout
      });
      
      const rolePromise = fetchUserRole(userId);
      
      const role = await Promise.race([rolePromise, timeoutPromise]) as string | null;
      setUserRole(role);
      
      // If no role found, try to get it from user metadata or create one
      if (!role) {
        console.log("No role found, checking user metadata and creating role...");
        
        try {
          // Get the current user to access metadata
          const { data: { user: currentUser } } = await supabase.auth.getUser();
          const intendedRole = currentUser?.user_metadata?.role || 'student';
          
          console.log('Intended role from metadata:', intendedRole);
          
          // Try to create the role based on user metadata
          const { error: insertError } = await supabase
            .from('user_roles')
            .insert({ user_id: userId, role: intendedRole });
          
          if (insertError) {
            console.error("Role creation error:", insertError);
            // If role already exists, try to fetch it
            if (insertError.code === '23505') { // Unique constraint violation
              const existingRole = await fetchUserRole(userId);
              setUserRole(existingRole || intendedRole);
            } else {
              // Use the intended role from metadata as fallback
              setUserRole(intendedRole);
            }
          } else {
            // Role created successfully, use the intended role
            setUserRole(intendedRole);
          }
        } catch (error) {
          console.error("Error handling missing role:", error);
          // Final fallback - use student role
          setUserRole('student');
        }
      }
    } catch (error) {
      console.error("Failed to fetch user role:", error);
      // Always set a fallback role to prevent infinite loading
      setUserRole('student');
    } finally {
      setRoleLoading(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    
    // Set up auth state listener FIRST
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!mounted) return;
        
        setSession(session);
        setUser(session?.user ?? null);
        
        // Fetch user role when user changes
        if (session?.user?.id) {
          handleRoleFetching(session.user.id);
        } else {
          setUserRole(null);
          setRoleLoading(false);
        }
        
        setLoading(false);
      }
    );

    // THEN check for existing session with timeout
    const initializeAuth = async () => {
      try {
        const timeoutPromise = new Promise((_, reject) => {
          setTimeout(() => reject(new Error('Session check timeout')), 5000);
        });
        
        const sessionPromise = supabase.auth.getSession();
        
        const { data: { session } } = await Promise.race([sessionPromise, timeoutPromise]) as any;
        
        if (!mounted) return;
        
        setSession(session);
        setUser(session?.user ?? null);
        
        // Fetch user role for existing session
        if (session?.user?.id) {
          handleRoleFetching(session.user.id);
        } else {
          setUserRole(null);
          setRoleLoading(false);
        }
        
        setLoading(false);
      } catch (error) {
        console.error("Session initialization failed:", error);
        if (mounted) {
          setLoading(false);
          setRoleLoading(false);
        }
      }
    };

    initializeAuth();

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const validateEmailDomain = (email: string): boolean => {
    const allowedDomain = "@eec.srmrmp.edu.in";
    return email.toLowerCase().endsWith(allowedDomain.toLowerCase());
  };

  const signIn = async (email: string, password: string) => {
    try {
      // Validate email domain
      if (!validateEmailDomain(email)) {
        return { 
          error: new Error("Invalid email domain. Please use your institutional email ending with @eec.srmrmp.edu.in") 
        };
      }

      const { error, data } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) {
        console.error("Authentication failed:", error);
        
        // Show user-friendly error messages based on error type
        let errorMessage = "Please check your credentials and try again.";
        let errorTitle = "Login Failed";
        
        if (error.message.includes("Invalid login credentials")) {
          errorMessage = "The email or password you entered is incorrect.";
        } else if (error.message.includes("Email not confirmed")) {
          errorTitle = "Email Not Verified";
          errorMessage = "Please check your email and click the verification link before signing in.";
        } else if (error.message.includes("Too many requests")) {
          errorTitle = "Too Many Attempts";
          errorMessage = "Too many login attempts. Please wait a few minutes before trying again.";
        } else if (error.message.includes("Network")) {
          errorTitle = "Connection Error";
          errorMessage = "Unable to connect to the server. Please check your internet connection.";
        }
        
        toast({
          title: errorTitle,
          description: errorMessage,
          variant: "destructive",
        });
        
        return { error };
      }
      
      // Show success message
      toast({
        title: "Welcome back!",
        description: "Successfully signed in. Redirecting to your dashboard...",
      });
      
      // Ensure user role exists after successful authentication
      if (data?.user?.id) {
        try {
          await ensureUserRole();
        } catch (roleError) {
          console.error("Role verification failed after login:", roleError);
          toast({
            title: "Role Verification Issue",
            description: "There was an issue verifying your account role. You may be redirected to a default dashboard.",
            variant: "destructive",
          });
          // Don't fail the login if role creation fails - this is handled gracefully
          // The navigation logic in Index.tsx will handle missing roles with fallbacks
        }
      }
      
      // Remove direct navigation - let Index.tsx handle role-based routing
      return { error: null };
    } catch (error) {
      console.error("Unexpected error during sign in:", error);
      toast({
        title: "Unexpected Error",
        description: "An unexpected error occurred during sign in. Please try again.",
        variant: "destructive",
      });
      return { error: error as Error };
    }
  };

  const signUp = async (
    email: string,
    password: string,
    name: string,
    role: string,
    department?: string
  ) => {
    try {
      // Validate email domain
      if (!validateEmailDomain(email)) {
        return { 
          error: new Error("Invalid email domain. Please use your institutional email ending with @eec.srmrmp.edu.in") 
        };
      }

      const redirectUrl = `${window.location.origin}/`;
      
      const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            name,
            role,
            department: department || null,
          },
        },
      });

      if (error) {
        console.error("Registration failed:", error);
        
        // Show user-friendly error messages based on error type
        let errorMessage = "Please check your information and try again.";
        let errorTitle = "Registration Failed";
        
        if (error.message.includes("already registered")) {
          errorMessage = "An account with this email already exists. Please sign in instead.";
        } else if (error.message.includes("Password")) {
          errorMessage = "Password must be at least 6 characters long.";
        } else if (error.message.includes("Email")) {
          errorMessage = "Please enter a valid email address.";
        } else if (error.message.includes("Network")) {
          errorTitle = "Connection Error";
          errorMessage = "Unable to connect to the server. Please check your internet connection.";
        }
        
        toast({
          title: errorTitle,
          description: errorMessage,
          variant: "destructive",
        });
        
        return { error };
      }
      
      toast({
        title: "Registration Successful!",
        description: "Please check your email to verify your account before signing in.",
      });
      
      navigate("/");
      return { error: null };
    } catch (error) {
      console.error("Unexpected error during sign up:", error);
      toast({
        title: "Unexpected Error",
        description: "An unexpected error occurred during registration. Please try again.",
        variant: "destructive",
      });
      return { error: error as Error };
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    setUserRole(null);
    navigate("/login");
  };

  const fetchUserRole = async (userId: string, retryCount = 0): Promise<string | null> => {
    const maxRetries = 2; // Reduced retries
    const baseDelay = 500; // Reduced delay

    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .maybeSingle();

      if (error) {
        console.error(`fetchUserRole attempt ${retryCount + 1} error:`, error);
        throw error;
      }

      if (data?.role) {
        return data.role;
      }

      return null;
    } catch (error) {
      if (retryCount < maxRetries) {
        const delay = baseDelay * (retryCount + 1); // Linear backoff instead of exponential
        await new Promise(resolve => setTimeout(resolve, delay));
        return fetchUserRole(userId, retryCount + 1);
      }
      
      console.error("fetchUserRole: Max retries exceeded:", error);
      throw error;
    }
  };

  const ensureUserRole = async () => {
    // Get current session to ensure we have the latest user data
    const { data: { session } } = await supabase.auth.getSession();
    const currentUserId = session?.user?.id;
    
    if (!currentUserId) {
      console.warn("ensureUserRole: No user ID available");
      return;
    }

    try {
      setRoleLoading(true);
      
      // First try to fetch existing role
      const existingRole = await fetchUserRole(currentUserId);
      
      if (existingRole) {
        // User already has a role, use it
        setUserRole(existingRole);
        return;
      }

      // No role exists, try to get intended role from user metadata
      const { data: { user: authUser } } = await supabase.auth.getUser();
      const intendedRole = authUser?.user_metadata?.role || 'student';
      
      console.log('Creating role for user:', currentUserId, 'intended role:', intendedRole);
      
      // Create role based on user metadata
      const { error: insertError } = await supabase
        .from('user_roles')
        .insert({ user_id: currentUserId, role: intendedRole });
      
      if (insertError) {
        console.error("ensureUserRole insert error:", insertError);
        // If insert fails, just use the intended role as fallback
        setUserRole(intendedRole);
        return;
      }
      
      // Successfully created role
      setUserRole(intendedRole);
      
      // Also try to fetch to confirm
      const updatedRole = await fetchUserRole(currentUserId);
      setUserRole(updatedRole || 'student');
    } catch (error) {
      console.error("ensureUserRole: Failed to ensure user role:", error);
      setUserRole('student'); // Always provide a fallback
    } finally {
      setRoleLoading(false);
    }
  };

  const retryRoleLoading = () => {
    if (user?.id) {
      handleRoleFetching(user.id);
    }
  };

  return (
    <AuthContext.Provider value={{ user, session, userRole, roleLoading, signIn, signUp, signOut, ensureUserRole, loading, retryRoleLoading }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
