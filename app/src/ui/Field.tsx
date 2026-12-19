import type { InputHTMLAttributes } from 'react'
import './Field.css'

type Props = InputHTMLAttributes<HTMLInputElement> & { label: string }

export function Field({ label, ...rest }: Props) {
  return (
    <label className="field">
      {label}
      <input {...rest} />
    </label>
  )
}
