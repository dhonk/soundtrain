import { expect, test, type Route } from '@playwright/test'
import type { AnswerResult, Category, Question, Score, User } from '@/api/types.ts'

const TITLES = ['Intervals', 'Harmony', 'Chords', 'Melody']

const question = (category: Category): Question => ({
  id: 1,
  category,
  play: [[60], [64]],
  shown: category === 'interval' ? [60] : [],
  choices: category === 'chord' ? ['maj', 'min'] : [],
  answer_length: category === 'chord' ? 0 : 2,
})

/** Fake API: signed out until login; every answer is correct. */
async function mockApi(route: Route): Promise<void> {
  const request = route.request()
  const path = new URL(request.url()).pathname
  const json = (body: unknown, status = 200) => route.fulfill({ status, json: body })
  const user: User = { id: 1, username: 'ada' }
  if (path === '/api/auth/me') return json({ detail: 'Not signed in' }, 401)
  if (path === '/api/auth/login') return json(user)
  if (path === '/api/scores') return json([])
  if (path === '/api/questions') {
    const { category } = request.postDataJSON() as { category: Category }
    return json(question(category))
  }
  if (path === '/api/questions/1/answer') {
    const { guess } = request.postDataJSON() as { guess: AnswerResult['solution'] }
    const score: Score = {
      category: 'interval',
      attempts: 1,
      correct: 1,
      streak: 1,
      best_streak: 1,
    }
    return json({ correct: true, solution: guess, score } satisfies AnswerResult)
  }
  return json({ detail: 'Not found' }, 404)
}

test('signs in and answers each category', async ({ page }) => {
  await page.addInitScript(() => {
    const node = () => ({
      gain: { setValueAtTime: () => null, linearRampToValueAtTime: () => null },
      frequency: {},
      connect: () => null,
      start: () => null,
      stop: () => null,
    })
    class FakeAudioContext {
      currentTime = 0
      destination = {}
      resume = () => Promise.resolve()
      createGain = node
      createOscillator = node
    }
    Object.assign(globalThis, { AudioContext: FakeAudioContext })
  })
  await page.route('**/api/**', mockApi)
  await page.goto('/')

  await page.getByLabel('Username').fill('ada')
  await page.getByLabel('Password').fill('secret')
  await page.getByRole('button', { name: 'Sign in' }).click()

  for (const title of TITLES) {
    await page.getByRole('button', { name: `Play ${title}` }).click()
    if (title === 'Chords') {
      await page.getByRole('button', { name: 'Major', exact: true }).click()
    } else {
      await page.getByRole('spinbutton').first().press('ArrowUp')
      await page.getByRole('button', { name: 'Submit' }).click()
    }
    await expect(page.getByText('Correct!')).toBeVisible()
    await page.getByRole('button', { name: 'Back' }).click()
  }
})
