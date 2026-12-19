import { useEffect, useState } from 'react'
import { ApiError, logout, me } from '@/api/client.ts'
import type { Category, User } from '@/api/types.ts'
import { Auth } from '@/screens/Auth.tsx'
import { Game } from '@/screens/Game.tsx'
import { Home } from '@/screens/Home.tsx'
import { Profile } from '@/screens/Profile.tsx'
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
  const [profile, setProfile] = useState(false)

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
      setProfile(false)
      setSession({ status: 'signedOut' })
    }, fail)
  }

  return (
    <>
      <header className="shell__header">
        <h1 className="shell__wordmark">soundtrain</h1>
        {session.status === 'signedIn' && (
          <>
            <Button
              variant="ghost"
              onClick={() => {
                setCategory(null)
                setProfile(true)
              }}
            >
              {session.user.username}
            </Button>
            <Button variant="ghost" onClick={signOut}>
              Sign out
            </Button>
          </>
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
            (profile ? (
              <Profile
                username={session.user.username}
                onBack={() => {
                  setProfile(false)
                }}
              />
            ) : category === null ? (
              <Home onPlay={setCategory} />
            ) : (
              <Game
                category={category}
                onBack={() => {
                  setCategory(null)
                }}
              />
            ))}
        </main>
      )}
    </>
  )
}

export default App
