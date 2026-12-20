import { useEffect, useState, type SubmitEvent } from 'react'
import { ApiError, googleEnabled, login, register } from '@/api/client.ts'
import type { User } from '@/api/types.ts'
import { Button } from '@/ui/Button.tsx'
import { Card } from '@/ui/Card.tsx'
import { Field } from '@/ui/Field.tsx'
import './Auth.css'

const ERRORS: Partial<Record<number, string>> = {
  401: 'Wrong username or password.',
  409: 'That username is taken.',
  422: 'Invalid username or password.',
}

export function Auth({ onSignedIn }: { onSignedIn: (user: User) => void }) {
  const [isLogin, setIsLogin] = useState(true)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [google, setGoogle] = useState(false)

  useEffect(() => {
    googleEnabled().then(
      ({ enabled }) => {
        setGoogle(enabled)
      },
      () => {
        setGoogle(false)
      },
    )
  }, [])

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      onSignedIn(await (isLogin ? login : register)(username, password))
    } catch (err) {
      const known = err instanceof ApiError ? ERRORS[err.status] : undefined
      setError(known ?? 'Something went wrong. Try again.')
      setBusy(false)
    }
  }

  return (
    <main className="auth">
      <Card className="auth__card">
        <h1 className="auth__title">{isLogin ? 'Sign in' : 'Create account'}</h1>
        <form className="auth__form" onSubmit={(event) => void submit(event)}>
          <Field
            label="Username"
            value={username}
            onChange={(event) => {
              setUsername(event.target.value)
            }}
            autoComplete="username"
            required
          />
          <Field
            label="Password"
            type="password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
            }}
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            required
          />
          {error && (
            <p className="auth__error" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy}>
            {isLogin ? 'Sign in' : 'Register'}
          </Button>
        </form>
        {google && (
          <a className="button button--ghost" href="/api/auth/google">
            Continue with Google
          </a>
        )}
        <Button
          variant="ghost"
          onClick={() => {
            setIsLogin(!isLogin)
            setError(null)
          }}
        >
          {isLogin ? 'Need an account? Register' : 'Have an account? Sign in'}
        </Button>
      </Card>
    </main>
  )
}
