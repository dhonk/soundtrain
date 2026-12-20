import { useEffect, useState } from 'react'
import { ApiError, logout, me } from '@/api/client.ts'
import type { Category, Me } from '@/api/types.ts'
import { Auth } from '@/screens/Auth.tsx'
import { Game } from '@/screens/Game.tsx'
import { Home } from '@/screens/Home.tsx'
import { Profile } from '@/screens/Profile.tsx'
import { UserMenu } from '@/shell/UserMenu.tsx'
import './App.css'

type Session =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; user: Me }

function App() {
  const [session, setSession] = useState<Session>({ status: 'loading' })
  const [view, setView] = useState<Category | 'profile' | null>(null)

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

  const signedOut = () => {
    setView(null)
    setSession({ status: 'signedOut' })
  }

  const signOut = () => {
    logout().then(signedOut, fail)
  }

  return (
    <>
      <header className="shell__header">
        <h1 className="shell__wordmark">
          <button
            type="button"
            onClick={() => {
              setView(null)
            }}
          >
            soundtrain
          </button>
        </h1>
        {session.status === 'signedIn' && (
          <UserMenu
            username={session.user.username}
            onProfile={() => {
              setView('profile')
            }}
            onSignOut={signOut}
          />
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
            (view === 'profile' ? (
              <Profile
                username={session.user.username}
                hasPassword={session.user.has_password}
                onPasswordSet={() => {
                  setSession({ status: 'signedIn', user: { ...session.user, has_password: true } })
                }}
                onBack={() => {
                  setView(null)
                }}
                onDeleted={signedOut}
              />
            ) : view === null ? (
              <Home onPlay={setView} />
            ) : (
              <Game
                category={view}
                onBack={() => {
                  setView(null)
                }}
              />
            ))}
        </main>
      )}
    </>
  )
}

export default App
