import { Button } from '@heroui/react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '@/auth/auth-context'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? 'font-semibold underline underline-offset-4' : 'hover:underline underline-offset-4'

export function Layout() {
  const { user, profile, signOut } = useAuth()

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-separator">
        <nav className="mx-auto flex max-w-3xl items-center gap-4 p-4">
          <NavLink to="/" className="mr-auto text-lg font-bold">
            App
          </NavLink>
          <NavLink to="/" end className={linkClass}>
            Home
          </NavLink>
          {user && (
            <>
              <NavLink to="/notes" className={linkClass}>
                My notes
              </NavLink>
              <NavLink to="/profile" className={linkClass}>
                Profile
              </NavLink>
              {profile?.role === 'admin' && (
                <NavLink to="/admin/users" className={linkClass}>
                  Users
                </NavLink>
              )}
              <Button size="sm" variant="secondary" onPress={signOut}>
                Sign out
              </Button>
            </>
          )}
          {!user && (
            <NavLink to="/sign-in" className={linkClass}>
              Sign in
            </NavLink>
          )}
        </nav>
      </header>
      <main className="mx-auto max-w-3xl p-4">
        <Outlet />
      </main>
    </div>
  )
}
