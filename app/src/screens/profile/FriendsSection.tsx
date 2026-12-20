import { useEffect, useState, type ReactNode, type SubmitEvent } from 'react'
import { acceptFriend, addFriend, ApiError, friends, removeFriend } from '@/api/client.ts'
import type { Friends, User } from '@/api/types.ts'
import { Button } from '@/ui/Button.tsx'
import { Card } from '@/ui/Card.tsx'
import { Field } from '@/ui/Field.tsx'
import './FriendsSection.css'

const ERRORS: Partial<Record<number, string>> = {
  400: "That's you",
  404: 'No such user',
  409: 'Already friends or requested',
}

export function FriendsSection() {
  const [lists, setLists] = useState<Friends>({ friends: [], incoming: [], outgoing: [] })
  const [username, setUsername] = useState('')
  const [error, setError] = useState<string | null>(null)

  const fail = (err: unknown) => {
    console.error(err)
    const known = err instanceof ApiError ? ERRORS[err.status] : undefined
    setError(known ?? 'Something went wrong. Try again.')
  }

  useEffect(() => {
    friends().then(setLists, fail)
  }, [])

  async function run(action: () => Promise<unknown>) {
    setError(null)
    try {
      await action()
      setLists(await friends())
    } catch (err) {
      fail(err)
    }
  }

  const add = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()
    void run(async () => {
      await addFriend(username)
      setUsername('')
    })
  }

  const group = (title: string, users: User[], actions: (user: User) => ReactNode) => (
    <>
      <h3>{title}</h3>
      {users.length === 0 ? (
        <p>No {title.toLowerCase()} yet.</p>
      ) : (
        <ul className="friends__list" aria-label={title}>
          {users.map((user) => (
            <li key={user.id}>
              <span>{user.username}</span>
              {actions(user)}
            </li>
          ))}
        </ul>
      )}
    </>
  )

  const button = (
    label: string,
    action: () => Promise<void>,
    variant: 'primary' | 'ghost' = 'ghost',
  ) => (
    <Button variant={variant} onClick={() => void run(action)}>
      {label}
    </Button>
  )

  return (
    <Card className="profile__section friends">
      <form className="friends__add" onSubmit={add}>
        <Field
          label="Username"
          value={username}
          onChange={(event) => {
            setUsername(event.target.value)
          }}
          required
        />
        <Button type="submit">Add friend</Button>
      </form>
      {error && <p role="alert">{error}</p>}
      {group('Incoming requests', lists.incoming, (user) => (
        <>
          {button('Accept', () => acceptFriend(user.id), 'primary')}
          {button('Decline', () => removeFriend(user.id))}
        </>
      ))}
      {group('Outgoing requests', lists.outgoing, (user) =>
        button('Cancel', () => removeFriend(user.id)),
      )}
      {group('Friends', lists.friends, (user) => button('Remove', () => removeFriend(user.id)))}
    </Card>
  )
}
