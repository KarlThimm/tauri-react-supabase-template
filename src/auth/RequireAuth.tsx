import { Spinner } from '@heroui/react'
import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import type { AppRole } from '@/lib/supabase'
import { useAuth } from './auth-context'

/**
 * Route guard for the UI only. It improves UX, it does not protect data:
 * every table must still enforce access with Row Level Security.
 */
export function RequireAuth({ children, role }: { children: ReactNode; role?: AppRole }) {
  const { user, profile, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex justify-center p-10">
        <Spinner aria-label="Loading" />
      </div>
    )
  }
  if (!user) return <Navigate to="/sign-in" replace state={{ from: location.pathname }} />
  if (role && profile?.role !== role) return <Navigate to="/" replace />
  return <>{children}</>
}
