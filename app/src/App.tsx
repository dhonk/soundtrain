import { useEffect, useState } from 'react'
import { ApiError, logout, me } from '@/api/client.ts'
import type { Category, User } from '@/api/types.ts'
import { Auth } from '@/screens/Auth.tsx'
import { Home } from '@/screens/Home.tsx'
import { Button } from '@/ui/Button.tsx'
import './App.css'

type Session =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; user: User }

function App() {
  const [session, setSession] = useState<Session>({ status: 'loading' })
  const [category, setCategory] = useState<Category | null>(null)

  const fail = (error: unknown) => {
    console.error(error)
    setSession({ status: 'error' })
  }

  useEffect(() => {
    me().then(
      (user) => {
        setSession({ status: 'signedIn', user })
      },
      (error: unknown) => {
        if (error instanceof ApiError && error.status === 401) setSession({ status: 'signedOut' })
        else fail(error)
      },
    )
  }, [])

  const signOut = () => {
    logout().then(() => {
      setCategory(null)
      setSession({ status: 'signedOut' })
    }, fail)
  }

  return (
    <>
      <header className="shell__header">
        <h1 className="shell__wordmark">soundtrain</h1>
        {session.status === 'signedIn' && (
          <div>
            <span>{session.user.username}</span>
            <Button variant="ghost" onClick={signOut}>
              Sign out
            </Button>
          </div>
        )}
      </header>
      {session.status === 'signedOut' ? (
        <Auth
          onSignedIn={(user) => {
            setSession({ status: 'signedIn', user })
          }}
        />
      ) : (
        <main className="shell__main">
          {session.status === 'loading' && <p role="status">Loading…</p>}
          {session.status === 'error' && <p role="alert">Something went wrong. Reload.</p>}
          {session.status === 'signedIn' &&
            (category === null ? (
              <Home onPlay={setCategory} />
            ) : (
              <section>
                <h2>{category}</h2>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setCategory(null)
                  }}
                >
                  Back
                </Button>
              </section>
            ))}
        </main>
      )}
    </>
  )
}

export default App
