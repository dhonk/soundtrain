import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { acceptFriend, addFriend, ApiError, friends, removeFriend } from '@/api/client.ts'
import { FriendsSection } from '@/screens/profile/FriendsSection.tsx'

vi.mock('@/api/client.ts', async (importOriginal) => ({
  ApiError: (await importOriginal<typeof import('@/api/client.ts')>()).ApiError,
  friends: vi.fn(),
  addFriend: vi.fn(),
  acceptFriend: vi.fn(),
  removeFriend: vi.fn(),
}))

const mockFriends = vi.mocked(friends)
const ann = { id: 1, username: 'ann' }
const bob = { id: 2, username: 'bob' }
const cy = { id: 3, username: 'cy' }

const button = async (list: string, name: string) =>
  within(await screen.findByRole('list', { name: list })).getByRole('button', { name })

describe('FriendsSection', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockFriends.mockResolvedValue({ friends: [ann], incoming: [bob], outgoing: [cy] })
  })

  it('renders friends and requests', async () => {
    render(<FriendsSection />)
    expect(await screen.findByRole('list', { name: 'Friends' })).toHaveTextContent('ann')
    expect(screen.getByRole('list', { name: 'Incoming requests' })).toHaveTextContent('bob')
    expect(screen.getByRole('list', { name: 'Outgoing requests' })).toHaveTextContent('cy')
  })

  it('shows an empty state', async () => {
    mockFriends.mockResolvedValue({ friends: [], incoming: [], outgoing: [] })
    render(<FriendsSection />)
    expect(await screen.findByText('No friends yet.')).toBeInTheDocument()
  })

  const add = (username: string) => {
    fireEvent.change(screen.getByLabelText('Username'), { target: { value: username } })
    fireEvent.click(screen.getByRole('button', { name: 'Add friend' }))
  }

  it('adds a friend and refetches', async () => {
    vi.mocked(addFriend).mockResolvedValue(cy)
    render(<FriendsSection />)
    add('cy')
    await vi.waitFor(() => {
      expect(mockFriends).toHaveBeenCalledTimes(2)
    })
    expect(addFriend).toHaveBeenCalledWith('cy')
    expect(screen.getByLabelText('Username')).toHaveValue('')
  })

  it('shows an add error', async () => {
    vi.mocked(addFriend).mockRejectedValue(new ApiError(404, 'nope'))
    render(<FriendsSection />)
    add('zed')
    expect(await screen.findByRole('alert')).toHaveTextContent('No such user')
  })

  it('accepts an incoming request', async () => {
    render(<FriendsSection />)
    fireEvent.click(await button('Incoming requests', 'Accept'))
    expect(acceptFriend).toHaveBeenCalledWith(2)
    await vi.waitFor(() => {
      expect(mockFriends).toHaveBeenCalledTimes(2)
    })
  })

  it('removes a friend', async () => {
    render(<FriendsSection />)
    fireEvent.click(await button('Friends', 'Remove'))
    expect(removeFriend).toHaveBeenCalledWith(1)
    await vi.waitFor(() => {
      expect(mockFriends).toHaveBeenCalledTimes(2)
    })
  })
})
