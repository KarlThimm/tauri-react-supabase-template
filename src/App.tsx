import { Route, Routes } from 'react-router-dom'
import { RequireAuth } from '@/auth/RequireAuth'
import { Layout } from '@/components/Layout'
import { AdminUsersPage } from '@/features/admin/AdminUsersPage'
import { SignInPage } from '@/features/auth/SignInPage'
import { HomePage } from '@/features/notes/HomePage'
import { MyNotesPage } from '@/features/notes/MyNotesPage'
import { ProfilePage } from '@/features/profile/ProfilePage'

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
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
