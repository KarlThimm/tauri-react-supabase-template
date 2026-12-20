import { Alert, Button, Card, Input, Label, TextField } from '@heroui/react'
import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/auth/auth-context'
import { ErrorAlert } from '@/components/ErrorAlert'
import { supabase } from '@/lib/supabase'

type Mode = 'sign-in' | 'sign-up'

export function SignInPage() {
  const { user } = useAuth()
  const location = useLocation()
  const [mode, setMode] = useState<Mode>('sign-in')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<Error | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const from = (location.state as { from?: string } | null)?.from ?? '/notes'
  if (user) return <Navigate to={from} replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setNotice(null)
    const { data, error } =
      mode === 'sign-in'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: window.location.origin },
          })
    setBusy(false)
    if (error) return setError(error)
    if (mode === 'sign-up' && !data.session) {
      setNotice('Check your email for a confirmation link.')
    }
  }

  return (
    <section className="mx-auto max-w-sm space-y-4">
      <h1 className="text-2xl font-semibold">
        {mode === 'sign-in' ? 'Sign in' : 'Create account'}
      </h1>
      <Card>
        <Card.Content>
          <form className="flex flex-col gap-3" onSubmit={submit}>
            <TextField
              isRequired
              type="email"
              value={email}
              onChange={setEmail}
              autoComplete="email"
            >
              <Label>Email</Label>
              <Input />
            </TextField>
            <TextField
              isRequired
              type="password"
              value={password}
              onChange={setPassword}
              minLength={10}
              autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
            >
              <Label>Password</Label>
              <Input />
            </TextField>
            <Button type="submit" isDisabled={busy}>
              {mode === 'sign-in' ? 'Sign in' : 'Sign up'}
            </Button>
          </form>
        </Card.Content>
        <Card.Footer>
          <Button
            variant="ghost"
            size="sm"
            onPress={() => setMode(mode === 'sign-in' ? 'sign-up' : 'sign-in')}
          >
            {mode === 'sign-in' ? 'Need an account? Sign up' : 'Have an account? Sign in'}
          </Button>
        </Card.Footer>
      </Card>
      {error && <ErrorAlert error={error} />}
      {notice && (
        <Alert status="success">
          <Alert.Content>
            <Alert.Description>{notice}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}
      {import.meta.env.DEV && (
        <p className="text-sm text-muted">
          Local dev users: <code>admin@example.com</code> / <code>user@example.com</code>, password{' '}
          <code>password123</code>.
        </p>
      )}
    </section>
  )
}
