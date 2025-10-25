// Ambient declarations to fix IDE/TS errors for locally-added modules and RPCs
declare module '@/lib/roleKeys' {
  export function validateRoleKey(role: string, key: string): boolean
  export const roleKeys: Record<string, string>
}

// Extend Supabase generated Database Functions to include custom RPCs
declare module '@/integrations/supabase/types' {
  // Augment the Database type to include the RPC we added via migration
  // This keeps the supabase client strongly typed for rpc('set_complaint_attachments', ...)
  interface Database {
    public: {
      Functions: {
        set_complaint_attachments: {
          Args: { p_id: string; p_urls: unknown[] }
          Returns: { success: boolean } | null
        }
      }
    }
  }
}
