import type { Session, User } from '@supabase/supabase-js'
import { createContext, useContext } from 'react'
import type { Tables } from '@/lib/supabase'

export type Profile = Pick<Tables<'profiles'>, 'id' | 'display_name' | 'avatar_path' | 'role'>

export interface AuthState {
  session: Session | null
  user: User | null
  profile: Profile | null
  loading: boolean
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
