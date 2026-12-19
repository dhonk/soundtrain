import { useState, type SubmitEvent } from 'react'
import { ApiError, changePassword, deleteAccount } from '@/api/client.ts'
import { Button } from '@/ui/Button.tsx'
import { Card } from '@/ui/Card.tsx'
import { Field } from '@/ui/Field.tsx'
import './AccountSection.css'

const ERRORS: Partial<Record<number, string>> = {
  403: 'Wrong password.',
  422: 'New password must be at least 8 characters.',
}

type Notice = { role: 'status' | 'alert'; text: string } | null

export function AccountSection({ onDeleted }: { onDeleted: () => void }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [password, setPassword] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<Notice>(null)

  async function run(event: SubmitEvent<HTMLFormElement>, action: () => Promise<void>) {
    event.preventDefault()
    setBusy(true)
    setNotice(null)
    try {
      await action()
    } catch (err) {
      const known = err instanceof ApiError ? ERRORS[err.status] : undefined
      setNotice({ role: 'alert', text: known ?? 'Something went wrong. Try again.' })
    }
    setBusy(false)
  }

  const change = async () => {
    await changePassword(current, next)
    setCurrent('')
    setNext('')
    setNotice({ role: 'status', text: 'Password changed.' })
  }

  const remove = async () => {
    await deleteAccount(password)
    onDeleted()
  }

  return (
    <Card className="profile__section account">
      <h3>Account</h3>
      <form className="account__form" onSubmit={(event) => void run(event, change)}>
        <Field
          label="Current password"
          type="password"
          value={current}
          onChange={(event) => {
            setCurrent(event.target.value)
          }}
          autoComplete="current-password"
          required
        />
        <Field
          label="New password"
          type="password"
          value={next}
          onChange={(event) => {
            setNext(event.target.value)
          }}
          autoComplete="new-password"
          required
        />
        <Button type="submit" disabled={busy}>
          Change password
        </Button>
      </form>
      {confirming ? (
        <form className="account__form" onSubmit={(event) => void run(event, remove)}>
          <Field
            label="Confirm password"
            type="password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
            }}
            autoComplete="current-password"
            required
          />
          <div className="account__actions">
            <Button type="submit" className="account__danger" disabled={busy}>
              Delete account
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setConfirming(false)
                setPassword('')
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <Button
          variant="ghost"
          className="account__danger"
          onClick={() => {
            setConfirming(true)
          }}
        >
          Delete account…
        </Button>
      )}
      {notice && (
        <p className={`account__${notice.role}`} role={notice.role}>
          {notice.text}
        </p>
      )}
    </Card>
  )
}
