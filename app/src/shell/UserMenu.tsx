import { useEffect, useRef, useState } from 'react'
import { Button } from '@/ui/Button.tsx'
import './UserMenu.css'

interface Props {
  username: string
  onProfile: () => void
  onSignOut: () => void
}

export function UserMenu({ username, onProfile, onSignOut }: Props) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
    }
  }, [open])

  const choose = (action: () => void) => () => {
    setOpen(false)
    action()
  }

  return (
    <div
      className="user-menu"
      ref={root}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return
        setOpen(false)
        trigger.current?.focus()
      }}
    >
      <Button
        ref={trigger}
        variant="ghost"
        className="user-menu__trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          setOpen(!open)
        }}
      >
        {username}
      </Button>
      {open && (
        <div className="user-menu__list" role="menu">
          <button
            type="button"
            role="menuitem"
            className="user-menu__item"
            onClick={choose(onProfile)}
          >
            Profile
          </button>
          <button
            type="button"
            role="menuitem"
            className="user-menu__item"
            onClick={choose(onSignOut)}
          >
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}
