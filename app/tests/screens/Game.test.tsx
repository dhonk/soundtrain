import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { answer, createQuestion, scores } from '@/api/client.ts'
import type { Question } from '@/api/types.ts'
import { play, playFeedback } from '@/audio/player.ts'
import { Game } from '@/screens/Game.tsx'

vi.mock('@/api/client.ts', () => ({
  createQuestion: vi.fn(),
  answer: vi.fn(),
  scores: vi.fn(),
}))
vi.mock('@/audio/player.ts', () => ({ play: vi.fn(), playFeedback: vi.fn() }))

const question: Question = {
  id: 7,
  category: 'chord',
  play: [[60, 64, 67]],
  shown: [],
  choices: ['maj', 'min'],
  answer_length: 1,
}
const score = { category: 'chord', attempts: 4, correct: 3, streak: 0, best_streak: 2 } as const

describe('Game', () => {
  beforeEach(() => {
    vi.mocked(createQuestion).mockReset().mockResolvedValue(question)
    vi.mocked(play).mockReset().mockResolvedValue()
    vi.mocked(playFeedback).mockReset().mockResolvedValue()
    vi.mocked(answer).mockReset()
    vi.mocked(scores)
      .mockReset()
      .mockResolvedValue([{ ...score, streak: 5, best_streak: 9 }])
  })

  it('loads a question and plays it', async () => {
    render(<Game category="chord" onBack={vi.fn()} />)
    expect(screen.getByRole('status')).toHaveTextContent(/loading/i)
    expect(await screen.findByRole('button', { name: 'Major' })).toBeInTheDocument()
    expect(createQuestion).toHaveBeenCalledWith('chord')
    expect(play).toHaveBeenCalledWith(question.play)
  })

  it('replays on demand', async () => {
    render(<Game category="chord" onBack={vi.fn()} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Replay' }))
    expect(play).toHaveBeenCalledTimes(2)
  })

  it('shows the category score before answering', async () => {
    render(<Game category="chord" onBack={vi.fn()} />)
    expect(await screen.findByText('9')).toBeInTheDocument()
    expect(screen.getByText('75%')).toBeInTheDocument()
  })

  it('shows no stats when scores fail', async () => {
    vi.mocked(scores).mockRejectedValue(new Error('boom'))
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    render(<Game category="chord" onBack={vi.fn()} />)
    await screen.findByRole('button', { name: 'Major' })
    expect(logged).toHaveBeenCalled()
    expect(screen.queryByText('Streak')).not.toBeInTheDocument()
    logged.mockRestore()
  })

  it('shows verdict, solution and score after answering', async () => {
    vi.mocked(answer).mockResolvedValue({ correct: false, solution: 'maj', score })
    render(<Game category="chord" onBack={vi.fn()} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Minor' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Incorrect')
    expect(answer).toHaveBeenCalledWith(7, 'min')
    expect(screen.getByText('Solution: Major')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.queryByText('9')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Major' })).toBeDisabled()
  })

  it('plays feedback for the result', async () => {
    vi.mocked(answer).mockResolvedValue({ correct: false, solution: 'maj', score })
    render(<Game category="chord" onBack={vi.fn()} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Minor' }))
    await screen.findByRole('status')
    expect(playFeedback).toHaveBeenCalledWith(false)
  })

  it('shows pitch names for note solutions', async () => {
    const notes: Question = { ...question, category: 'interval', shown: [60] }
    vi.mocked(createQuestion).mockResolvedValue(notes)
    vi.mocked(answer).mockResolvedValue({ correct: true, solution: [67], score })
    render(<Game category="interval" onBack={vi.fn()} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Submit' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Correct')
    expect(screen.getByText('Solution: G4')).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('fetches a new question on Next', async () => {
    vi.mocked(answer).mockResolvedValue({ correct: true, solution: 'maj', score })
    render(<Game category="chord" onBack={vi.fn()} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Major' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Next' }))
    expect(await screen.findByRole('button', { name: 'Major' })).toBeEnabled()
    expect(createQuestion).toHaveBeenCalledTimes(2)
  })

  it('fetches a new question on Enter after answering', async () => {
    vi.mocked(answer).mockResolvedValue({ correct: true, solution: 'maj', score })
    render(<Game category="chord" onBack={vi.fn()} />)
    fireEvent.keyDown(window, { key: 'Enter' })
    expect(createQuestion).toHaveBeenCalledTimes(1)
    fireEvent.click(await screen.findByRole('button', { name: 'Major' }))
    await screen.findByRole('button', { name: 'Next' })
    fireEvent.keyDown(window, { key: 'Enter' })
    expect(await screen.findByRole('button', { name: 'Major' })).toBeEnabled()
    expect(createQuestion).toHaveBeenCalledTimes(2)
  })

  it('shows Next only after answering', async () => {
    render(<Game category="chord" onBack={vi.fn()} />)
    await screen.findByRole('button', { name: 'Major' })
    expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument()
  })

  it('shows how to play per category', async () => {
    const { unmount } = render(<Game category="chord" onBack={vi.fn()} />)
    expect(await screen.findByText(/Pick the chord/)).toBeInTheDocument()
    unmount()
    vi.mocked(createQuestion).mockResolvedValue({ ...question, category: 'melody', shown: [60] })
    render(<Game category="melody" onBack={vi.fn()} />)
    expect(await screen.findByText(/flat\/sharp/)).toBeInTheDocument()
  })

  it('shows an alert when loading fails', async () => {
    vi.mocked(createQuestion).mockRejectedValue(new Error('boom'))
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    render(<Game category="chord" onBack={vi.fn()} />)
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    logged.mockRestore()
  })
})
