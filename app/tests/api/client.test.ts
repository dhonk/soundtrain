import { afterEach, describe, expect, it, vi } from 'vitest'
import * as api from '@/api/client.ts'
import { ApiError } from '@/api/client.ts'

type FetchMock = ReturnType<typeof vi.fn<typeof fetch>>

function stubFetch(status: number, body?: unknown): FetchMock {
  const fetchMock = vi.fn<typeof fetch>(() =>
    Promise.resolve(
      new Response(body === undefined ? null : JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      }),
    ),
  )
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

function firstCall(fetchMock: FetchMock): { url: string; init: RequestInit } {
  const [url, init] = fetchMock.mock.calls[0] ?? []
  if (typeof url !== 'string') throw new Error('fetch was not called with a string url')
  return { url, init: init ?? {} }
}

function jsonBody(init: RequestInit): unknown {
  if (typeof init.body !== 'string') throw new Error('body is not a string')
  return JSON.parse(init.body)
}

afterEach(() => {
  vi.unstubAllGlobals()
})

const user = { id: 1, username: 'ann' }
const score = { category: 'interval', attempts: 2, correct: 1, streak: 0, best_streak: 1 }

describe('api client', () => {
  it.each([
    ['register', () => api.register('ann', 'password1'), '/api/auth/register', 201],
    ['login', () => api.login('ann', 'password1'), '/api/auth/login', 200],
  ] as const)('%s posts credentials', async (_name, call, path, status) => {
    const fetchMock = stubFetch(status, user)
    await expect(call()).resolves.toEqual(user)
    const { url, init } = firstCall(fetchMock)
    expect(url).toBe(path)
    expect(init.method).toBe('POST')
    expect(init.credentials).toBe('include')
    expect(jsonBody(init)).toEqual({ username: 'ann', password: 'password1' })
  })

  it('logout posts and handles 204', async () => {
    const fetchMock = stubFetch(204)
    await expect(api.logout()).resolves.toBeUndefined()
    const { url, init } = firstCall(fetchMock)
    expect(url).toBe('/api/auth/logout')
    expect(init.method).toBe('POST')
  })

  it('me gets the current user', async () => {
    const fetchMock = stubFetch(200, user)
    await expect(api.me()).resolves.toEqual(user)
    const { url, init } = firstCall(fetchMock)
    expect(url).toBe('/api/auth/me')
    expect(init.method).toBe('GET')
    expect(init.body).toBeUndefined()
  })

  it('createQuestion posts the category', async () => {
    const question = {
      id: 5,
      category: 'interval',
      play: [[60], [64]],
      shown: [60],
      choices: [],
      answer_length: 1,
    }
    const fetchMock = stubFetch(201, question)
    await expect(api.createQuestion('interval')).resolves.toEqual(question)
    const { url, init } = firstCall(fetchMock)
    expect(url).toBe('/api/questions')
    expect(init.method).toBe('POST')
    expect(jsonBody(init)).toEqual({ category: 'interval' })
  })

  it('answer posts the guess', async () => {
    const result = { correct: true, solution: 'maj', score }
    const fetchMock = stubFetch(200, result)
    await expect(api.answer(7, 'maj')).resolves.toEqual(result)
    const { url, init } = firstCall(fetchMock)
    expect(url).toBe('/api/questions/7/answer')
    expect(init.method).toBe('POST')
    expect(jsonBody(init)).toEqual({ guess: 'maj' })
  })

  it('scores gets all scores', async () => {
    const fetchMock = stubFetch(200, [score])
    await expect(api.scores()).resolves.toEqual([score])
    const { url, init } = firstCall(fetchMock)
    expect(url).toBe('/api/scores')
    expect(init.method).toBe('GET')
  })

  it.each([401, 404, 409, 422, 500])('throws ApiError with status %i', async (status) => {
    stubFetch(status, { detail: 'nope' })
    const error: unknown = await api.me().catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toHaveProperty('status', status)
  })
})
