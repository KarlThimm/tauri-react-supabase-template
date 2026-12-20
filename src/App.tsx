import { lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import { RequireAuth } from '@/auth/RequireAuth'
import { Layout } from '@/components/Layout'
import { HomePage } from '@/features/welcome/HomePage'

// Pages load on demand so the first screen stays small and fast.
const SignInPage = lazy(() =>
  import('@/features/auth/SignInPage').then((m) => ({ default: m.SignInPage })),
)
const PublicNotesPage = lazy(() =>
  import('@/features/notes/PublicNotesPage').then((m) => ({ default: m.PublicNotesPage })),
)
const MyNotesPage = lazy(() =>
  import('@/features/notes/MyNotesPage').then((m) => ({ default: m.MyNotesPage })),
)
const ProfilePage = lazy(() =>
  import('@/features/profile/ProfilePage').then((m) => ({ default: m.ProfilePage })),
)
const MfaPage = lazy(() => import('@/features/mfa/MfaPage').then((m) => ({ default: m.MfaPage })))
const AdminUsersPage = lazy(() =>
  import('@/features/admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage })),
)

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="explore" element={<PublicNotesPage />} />
        <Route path="sign-in" element={<SignInPage />} />
        <Route
          path="notes"
          element={
            <RequireAuth>
              <MyNotesPage />
            </RequireAuth>
          }
        />
        <Route
          path="profile"
          element={
            <RequireAuth>
              <ProfilePage />
            </RequireAuth>
          }
        />
        <Route
          path="mfa"
          element={
            <RequireAuth>
              <MfaPage />
            </RequireAuth>
          }
        />
        <Route
          path="admin/users"
          element={
            <RequireAuth role="admin">
              <AdminUsersPage />
            </RequireAuth>
          }
        />
        <Route path="*" element={<p>Page not found.</p>} />
      </Route>
    </Routes>
  )
}
