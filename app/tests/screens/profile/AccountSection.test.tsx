import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, changePassword, deleteAccount } from '@/api/client.ts'
import { AccountSection } from '@/screens/profile/AccountSection.tsx'

vi.mock('@/api/client.ts', async (importOriginal) => ({
  ApiError: (await importOriginal<typeof import('@/api/client.ts')>()).ApiError,
  changePassword: vi.fn(),
  deleteAccount: vi.fn(),
}))

const mockChange = vi.mocked(changePassword)
const mockDelete = vi.mocked(deleteAccount)

const props = { hasPassword: true, onPasswordSet: vi.fn() }

const type = (label: string, value: string) => {
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
}

const changeTo = (current: string, next: string) => {
  type('Current password', current)
  type('New password', next)
  fireEvent.click(screen.getByRole('button', { name: 'Change password' }))
}

describe('AccountSection', () => {
  beforeEach(() => {
    mockChange.mockReset().mockResolvedValue(undefined)
    mockDelete.mockReset().mockResolvedValue(undefined)
  })

  it('changes the password and clears the fields', async () => {
    render(<AccountSection {...props} onDeleted={vi.fn()} />)
    changeTo('old-secret', 'new-secret')
    expect(await screen.findByRole('status')).toHaveTextContent('Password changed.')
    expect(mockChange).toHaveBeenCalledWith('old-secret', 'new-secret')
    expect(screen.getByLabelText('Current password')).toHaveValue('')
    expect(screen.getByLabelText('New password')).toHaveValue('')
  })

  it.each([
    [403, 'Wrong password.'],
    [422, 'New password must be at least 8 characters.'],
    [500, 'Something went wrong. Try again.'],
  ])('shows the %i error', async (status, text) => {
    mockChange.mockRejectedValue(new ApiError(status, 'nope'))
    render(<AccountSection {...props} onDeleted={vi.fn()} />)
    changeTo('old-secret', 'short')
    expect(await screen.findByRole('alert')).toHaveTextContent(text)
  })

  it('shows a wrong password on delete and stays signed in', async () => {
    mockDelete.mockRejectedValue(new ApiError(403, 'nope'))
    const onDeleted = vi.fn()
    render(<AccountSection {...props} onDeleted={onDeleted} />)
    fireEvent.click(screen.getByRole('button', { name: 'Delete account…' }))
    type('Confirm password', 'bad')
    fireEvent.click(screen.getByRole('button', { name: 'Delete account' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong password.')
    expect(onDeleted).not.toHaveBeenCalled()
  })

  it('cancel hides the confirm step', () => {
    render(<AccountSection {...props} onDeleted={vi.fn()} />)
    expect(screen.queryByLabelText('Confirm password')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Delete account…' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByLabelText('Confirm password')).not.toBeInTheDocument()
    expect(mockDelete).not.toHaveBeenCalled()
  })

  it('sets a first password without the current one', async () => {
    const onPasswordSet = vi.fn()
    render(
      <AccountSection
        {...props}
        hasPassword={false}
        onPasswordSet={onPasswordSet}
        onDeleted={vi.fn()}
      />,
    )
    expect(screen.queryByLabelText('Current password')).not.toBeInTheDocument()
    type('New password', 'new-secret')
    fireEvent.click(screen.getByRole('button', { name: 'Set password' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Password set.')
    expect(mockChange).toHaveBeenCalledWith(undefined, 'new-secret')
    expect(onPasswordSet).toHaveBeenCalledOnce()
  })

  it('deletes a passwordless account by username', async () => {
    const onDeleted = vi.fn()
    render(<AccountSection {...props} hasPassword={false} onDeleted={onDeleted} />)
    fireEvent.click(screen.getByRole('button', { name: 'Delete account…' }))
    type('Type your username to confirm', 'ann')
    fireEvent.click(screen.getByRole('button', { name: 'Delete account' }))
    await waitFor(() => {
      expect(onDeleted).toHaveBeenCalledOnce()
    })
    expect(mockDelete).toHaveBeenCalledWith({ username: 'ann' })
  })

  it('shows a wrong username on passwordless delete', async () => {
    mockDelete.mockRejectedValue(new ApiError(403, 'nope'))
    render(<AccountSection {...props} hasPassword={false} onDeleted={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Delete account…' }))
    type('Type your username to confirm', 'bob')
    fireEvent.click(screen.getByRole('button', { name: 'Delete account' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Wrong username.')
  })
})
