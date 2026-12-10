import { useState, type SubmitEvent } from 'react'
import { ApiError, login, register } from '@/api/client.ts'
import type { User } from '@/api/types.ts'
import { Button } from '@/ui/Button.tsx'
import { Card } from '@/ui/Card.tsx'
import './Auth.css'

const ERRORS: Partial<Record<number, string>> = {
  401: 'Wrong username or password.',
  409: 'That username is taken.',
  422: 'Invalid username or password.',
}

function errorMessage(error: unknown): string {
  const known = error instanceof ApiError ? ERRORS[error.status] : undefined
  return known ?? 'Something went wrong. Try again.'
}

export function Auth({ onSignedIn }: { onSignedIn: (user: User) => void }) {
  const [isLogin, setIsLogin] = useState(true)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      onSignedIn(await (isLogin ? login : register)(username, password))
    } catch (err) {
      setError(errorMessage(err))
      setBusy(false)
    }
  }

  return (
    <main className="auth">
      <Card className="auth__card">
        <h1 className="auth__title">{isLogin ? 'Sign in' : 'Create account'}</h1>
        <form className="auth__form" onSubmit={(event) => void submit(event)}>
          <label className="auth__field">
            Username
            <input
              value={username}
              onChange={(event) => {
                setUsername(event.target.value)
              }}
              autoComplete="username"
              required
            />
          </label>
          <label className="auth__field">
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
              }}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              required
            />
          </label>
          {error && (
            <p className="auth__error" role="alert">
              {error}
            </p>
          )}
          <Button type="submit" disabled={busy}>
            {isLogin ? 'Sign in' : 'Register'}
          </Button>
        </form>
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
