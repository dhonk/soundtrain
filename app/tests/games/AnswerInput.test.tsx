import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Question } from '@/api/types.ts'
import { AnswerInput } from '@/games/AnswerInput.tsx'

const base: Question = {
  id: 1,
  category: 'melody',
  play: [],
  shown: [64],
  choices: [],
  answer_length: 2,
}

function renderInput(question: Question, disabled = false) {
  const onSubmit = vi.fn<(guess: number[] | string) => void>()
  render(<AnswerInput question={question} disabled={disabled} onSubmit={onSubmit} />)
  return onSubmit
}

describe('AnswerInput', () => {
  it('submits the raw chord choice clicked', () => {
    const onSubmit = renderInput({ ...base, category: 'chord', choices: ['maj', 'm7'] })
    fireEvent.click(screen.getByRole('button', { name: 'Minor 7th' }))
    expect(onSubmit).toHaveBeenCalledWith('m7')
  })

  it('submits the edited staff notes', () => {
    const onSubmit = renderInput(base)
    const notes = screen.getAllByRole('spinbutton')
    expect(notes).toHaveLength(2)
    fireEvent.keyDown(notes[1] as Element, { key: 'ArrowUp' })
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))
    expect(onSubmit).toHaveBeenCalledWith([64, 65])
  })

  it('blocks submitting when disabled', () => {
    const onSubmit = renderInput(base, true)
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))
    renderInput({ ...base, category: 'chord', choices: ['maj'] }, true)
    fireEvent.click(screen.getByRole('button', { name: 'Major' }))
    expect(onSubmit).not.toHaveBeenCalled()
  })
})
