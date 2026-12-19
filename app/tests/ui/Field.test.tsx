import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Field } from '@/ui/Field.tsx'

describe('Field', () => {
  it('labels its input and passes props through', () => {
    render(<Field label="Password" type="password" defaultValue="x" />)
    expect(screen.getByLabelText('Password')).toHaveAttribute('type', 'password')
  })
})
