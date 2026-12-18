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
    fireEvent.keyDown(screen.getByRole('spinbutton', { name: /^Note 3/ }), { key: 'ArrowUp' })
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))
    expect(onSubmit).toHaveBeenCalledWith([64, 65])
  })

  it('flats and sharps only the focused note', () => {
    const onSubmit = renderInput(base)
    fireEvent.focus(screen.getByRole('spinbutton', { name: /^Note 2/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Flat' }))
    fireEvent.focus(screen.getByRole('spinbutton', { name: /^Note 3/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Sharp' }))
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))
    expect(onSubmit).toHaveBeenCalledWith([63, 65])
  })

  it('blocks submitting when disabled', () => {
    renderInput(base, true)
    for (const name of ['Flat', 'Sharp', 'Submit']) {
      expect(screen.getByRole('button', { name })).toBeDisabled()
    }
  })
})
