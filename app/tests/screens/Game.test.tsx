import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { answer, createQuestion, saveRound, scores } from '@/api/client.ts'
import type { Question } from '@/api/types.ts'
import { play, playFeedback } from '@/audio/player.ts'
import { Game } from '@/screens/Game.tsx'

vi.mock('@/api/client.ts', () => ({
  createQuestion: vi.fn(),
  answer: vi.fn(),
  scores: vi.fn(),
  saveRound: vi.fn(),
}))
vi.mock('@/audio/player.ts', () => ({ play: vi.fn(), playFeedback: vi.fn() }))

const question: Question = {
  id: 7,
  category: 'chord',
  play: [[60, 64, 67]],
  shown: [],
  choices: ['maj', 'min'],
  answer_length: 1,
  level: 1,
}
const tenth = { category: 'chord', correct: 9, total: 10 } as const
const score = { category: 'chord', attempts: 4, correct: 3, streak: 0, best_streak: 2 } as const

describe('Game', () => {
  beforeEach(() => {
    vi.mocked(createQuestion).mockReset().mockResolvedValue(question)
    vi.mocked(play).mockReset().mockResolvedValue()
    vi.mocked(playFeedback).mockReset().mockResolvedValue()
    vi.mocked(answer).mockReset()
    vi.mocked(saveRound)
      .mockReset()
      .mockResolvedValue({ id: 1, finished_at: '', ...tenth })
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
    expect(screen.getByText('1/10')).toBeInTheDocument()
    expect(screen.getByText('—')).toBeInTheDocument()
  })

  it('tracks the question number and accuracy of this round', async () => {
    vi.mocked(answer).mockResolvedValueOnce({ correct: true, solution: 'maj', score })
    vi.mocked(answer).mockResolvedValueOnce({ correct: false, solution: 'maj', score })
    render(<Game category="chord" onBack={vi.fn()} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Major' }))
    expect(await screen.findByText('100%')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(await screen.findByText('2/10')).toBeInTheDocument()
    fireEvent.click(await screen.findByRole('button', { name: 'Minor' }))
    expect(await screen.findByText('50%')).toBeInTheDocument()
  })

  it("shows the current question's level", async () => {
    vi.mocked(createQuestion).mockResolvedValueOnce({ ...question, level: 3 })
    vi.mocked(createQuestion).mockResolvedValueOnce({ ...question, level: 4 })
    vi.mocked(answer).mockResolvedValue({ correct: true, solution: 'maj', score })
    render(<Game category="chord" onBack={vi.fn()} />)
    const level = () => screen.getByText('Level').nextElementSibling
    fireEvent.click(await screen.findByRole('button', { name: 'Major' }))
    expect(level()).toHaveTextContent('3')
    fireEvent.click(await screen.findByRole('button', { name: 'Next' }))
    await screen.findByText('2/10')
    expect(await screen.findByRole('button', { name: 'Major' })).toBeInTheDocument()
    expect(level()).toHaveTextContent('4')
  })

  it('ends the round after ten answers and starts a new one on Play again', async () => {
    vi.mocked(answer).mockResolvedValue({ correct: true, solution: 'maj', score })
    vi.mocked(answer).mockResolvedValueOnce({ correct: false, solution: 'maj', score })
    render(<Game category="chord" onBack={vi.fn()} />)
    for (let i = 0; i < 10; i++) {
      fireEvent.click(await screen.findByRole('button', { name: 'Major' }))
      fireEvent.click(await screen.findByRole('button', { name: 'Next' }))
    }
    expect(await screen.findByText('9/10 correct')).toBeInTheDocument()
    expect(createQuestion).toHaveBeenCalledTimes(10)
    const again = screen.getByRole('button', { name: 'Play again' })
    expect(again).toHaveFocus()
    fireEvent.click(again)
    expect(await screen.findByRole('button', { name: 'Major' })).toBeEnabled()
    expect(createQuestion).toHaveBeenCalledTimes(11)
    expect(screen.getByText('1/10')).toBeInTheDocument()
    expect(screen.getByText('—')).toBeInTheDocument()
  })

  it('saves the round once, when the tenth answer arrives', async () => {
    vi.mocked(answer).mockResolvedValue({ correct: true, solution: 'maj', score })
    vi.mocked(answer).mockResolvedValueOnce({ correct: false, solution: 'maj', score })
    render(<Game category="chord" onBack={vi.fn()} />)
    for (let i = 0; i < 9; i++) {
      fireEvent.click(await screen.findByRole('button', { name: 'Major' }))
      fireEvent.click(await screen.findByRole('button', { name: 'Next' }))
    }
    fireEvent.click(await screen.findByRole('button', { name: 'Major' }))
    expect(saveRound).not.toHaveBeenCalled()
    await screen.findByRole('button', { name: 'Next' })
    expect(saveRound).toHaveBeenCalledExactlyOnceWith(tenth)
  })

  it('logs a failed round save without blocking play', async () => {
    vi.mocked(answer).mockResolvedValue({ correct: true, solution: 'maj', score })
    vi.mocked(saveRound).mockRejectedValue(new Error('boom'))
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    render(<Game category="chord" onBack={vi.fn()} />)
    for (let i = 0; i < 10; i++) {
      fireEvent.click(await screen.findByRole('button', { name: 'Major' }))
      fireEvent.click(await screen.findByRole('button', { name: 'Next' }))
    }
    expect(await screen.findByText('10/10 correct')).toBeInTheDocument()
    expect(logged).toHaveBeenCalled()
    logged.mockRestore()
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

  it('shakes the card only after a wrong answer', async () => {
    vi.mocked(answer).mockResolvedValueOnce({ correct: false, solution: 'maj', score })
    vi.mocked(answer).mockResolvedValueOnce({ correct: true, solution: 'maj', score })
    const { container } = render(<Game category="chord" onBack={vi.fn()} />)
    const card = () => container.querySelector('.game__card')
    fireEvent.click(await screen.findByRole('button', { name: 'Minor' }))
    expect(card()).not.toHaveClass('game__card--wrong')
    await screen.findByRole('button', { name: 'Next' })
    expect(card()).toHaveClass('game__card--wrong')
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Major' }))
    await screen.findByRole('button', { name: 'Next' })
    expect(card()).not.toHaveClass('game__card--wrong')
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

  it('focuses Next after answering and fetches a new question on it', async () => {
    vi.mocked(answer).mockResolvedValue({ correct: true, solution: 'maj', score })
    render(<Game category="chord" onBack={vi.fn()} />)
    const major = await screen.findByRole('button', { name: 'Major' })
    expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument()
    fireEvent.click(major)
    const next = await screen.findByRole('button', { name: 'Next' })
    expect(next).toHaveFocus()
    fireEvent.click(next)
    expect(await screen.findByRole('button', { name: 'Major' })).toBeEnabled()
    expect(createQuestion).toHaveBeenCalledTimes(2)
  })

  it('shows how to play by keys and by touch', async () => {
    vi.mocked(createQuestion).mockResolvedValue({ ...question, category: 'melody', shown: [60] })
    render(<Game category="melody" onBack={vi.fn()} />)
    expect(await screen.findByText(/Enter submit/)).toBeInTheDocument()
    expect(screen.getByText(/swipe ←→ flat\/sharp/)).toBeInTheDocument()
  })

  it('shows an alert when loading fails', async () => {
    vi.mocked(createQuestion).mockRejectedValue(new Error('boom'))
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    render(<Game category="chord" onBack={vi.fn()} />)
    expect(await screen.findByRole('alert')).toBeInTheDocument()
    logged.mockRestore()
  })
})
