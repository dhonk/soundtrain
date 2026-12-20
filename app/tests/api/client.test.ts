import { afterEach, describe, expect, it, vi } from 'vitest'
import * as api from '@/api/client.ts'

function stubFetch(status: number, body?: unknown) {
  const fetchMock = vi.fn<typeof fetch>(() =>
    Promise.resolve(new Response(body === undefined ? null : JSON.stringify(body), { status })),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
})

const user = { id: 1, username: 'ann' }
const creds = { username: 'ann', password: 'password1' }
const score = { category: 'interval', attempts: 2, correct: 1, streak: 0, best_streak: 1 }
const question = {
  id: 5,
  category: 'interval',
  play: [[60], [64]],
  shown: [60],
  choices: [],
  answer_length: 1,
  level: 1,
}
const result = { correct: true, solution: 'maj', score }
const entry = { username: 'ann', correct: 3 }
const roundIn = { category: 'chord', correct: 7, total: 10 } as const
const round = { id: 2, ...roundIn, finished_at: '2026-01-01T00:00:00Z' }
const lists = { friends: [user], incoming: [], outgoing: [] }

describe('api client', () => {
  it.each([
    [() => api.register('ann', 'password1'), '/auth/register', 'POST', creds, 201, user],
    [() => api.login('ann', 'password1'), '/auth/login', 'POST', creds, 200, user],
    [() => api.logout(), '/auth/logout', 'POST', undefined, 204, undefined],
    [() => api.me(), '/auth/me', 'GET', undefined, 200, user],
    [() => api.googleEnabled(), '/auth/google/enabled', 'GET', undefined, 200, { enabled: true }],
    [
      () => api.changePassword('password1', 'password2'),
      '/auth/password',
      'POST',
      { current: 'password1', new: 'password2' },
      204,
      undefined,
    ],
    [
      () => api.deleteAccount({ password: 'password1' }),
      '/auth/me',
      'DELETE',
      { password: 'password1' },
      204,
      undefined,
    ],
    [
      () => api.createQuestion('interval'),
      '/questions',
      'POST',
      { category: 'interval' },
      201,
      question,
    ],
    [() => api.answer(7, 'maj'), '/questions/7/answer', 'POST', { guess: 'maj' }, 200, result],
    [() => api.scores(), '/scores', 'GET', undefined, 200, [score]],
    [() => api.leaderboard(), '/leaderboard', 'GET', undefined, 200, [entry]],
    [() => api.saveRound(roundIn), '/rounds', 'POST', roundIn, 201, round],
    [() => api.rounds(), '/rounds', 'GET', undefined, 200, [round]],
    [() => api.friends(), '/friends', 'GET', undefined, 200, lists],
    [() => api.addFriend('ann'), '/friends', 'POST', { username: 'ann' }, 201, user],
    [() => api.acceptFriend(1), '/friends/1/accept', 'POST', undefined, 204, undefined],
    [() => api.removeFriend(1), '/friends/1', 'DELETE', undefined, 204, undefined],
  ] as const)('$1', async (call, path, method, body, status, response) => {
    const fetchMock = stubFetch(status, response)
    await expect(call()).resolves.toEqual(response)
    expect(fetchMock).toHaveBeenCalledWith(
      `/api${path}`,
      expect.objectContaining({ method, body: body === undefined ? null : JSON.stringify(body) }),
    )
  })

  it('throws ApiError with the status', async () => {
    stubFetch(409, { detail: 'nope' })
    const error: unknown = await api.me().catch((e: unknown) => e)
    expect(error).toBeInstanceOf(api.ApiError)
    expect(error).toHaveProperty('status', 409)
  })
})
