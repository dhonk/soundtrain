import type {
  AnswerResult,
  Category,
  Friends,
  LeaderboardEntry,
  Me,
  Question,
  Round,
  RoundInput,
  Score,
  User,
} from './types.ts'

export class ApiError extends Error {
  readonly status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(
  method: 'GET' | 'POST' | 'DELETE',
  path: string,
  body?: unknown,
): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? null : JSON.stringify(body),
  })
  if (!response.ok) {
    throw new ApiError(response.status, `${method} ${path} failed: ${String(response.status)}`)
  }
  return (response.status === 204 ? undefined : await response.json()) as T
}

export const register = (username: string, password: string): Promise<Me> =>
  request('POST', '/auth/register', { username, password })

export const login = (username: string, password: string): Promise<Me> =>
  request('POST', '/auth/login', { username, password })

export const logout = (): Promise<void> => request('POST', '/auth/logout')

export const me = (): Promise<Me> => request('GET', '/auth/me')

export const googleEnabled = (): Promise<{ enabled: boolean }> =>
  request('GET', '/auth/google/enabled')

export const changePassword = (current: string | undefined, next: string): Promise<void> =>
  request('POST', '/auth/password', { current, new: next })

type Confirm = { password: string } | { username: string }

export const deleteAccount = (confirm: Confirm): Promise<void> =>
  request('DELETE', '/auth/me', confirm)

export const createQuestion = (category: Category): Promise<Question> =>
  request('POST', '/questions', { category })

export const answer = (id: number, guess: number[] | string): Promise<AnswerResult> =>
  request('POST', `/questions/${String(id)}/answer`, { guess })

export const scores = (): Promise<Score[]> => request('GET', '/scores')

export const leaderboard = (): Promise<LeaderboardEntry[]> => request('GET', '/leaderboard')

export const saveRound = (round: RoundInput): Promise<Round> => request('POST', '/rounds', round)

export const rounds = (): Promise<Round[]> => request('GET', '/rounds')

export const friends = (): Promise<Friends> => request('GET', '/friends')

export const addFriend = (username: string): Promise<User> =>
  request('POST', '/friends', { username })

export const acceptFriend = (id: number): Promise<void> =>
  request('POST', `/friends/${String(id)}/accept`)

export const removeFriend = (id: number): Promise<void> =>
  request('DELETE', `/friends/${String(id)}`)
