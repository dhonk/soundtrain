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
  level: 1,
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
    fireEvent.focus(screen.getByRole('spinbutton', { name: /^Note 3/ }))
    fireEvent.keyDown(window, { key: 'ArrowUp' })
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }))
    expect(onSubmit).toHaveBeenCalledWith([64, 65])
  })

  it('moves by natural steps with up/down and flats/sharps with left/right, clamped', () => {
    const onSubmit = renderInput({ ...base, shown: [60], answer_length: 1 })
    const keys = ['ArrowDown', 'ArrowUp', 'ArrowUp', 'ArrowRight', 'ArrowUp', 'ArrowLeft']
    for (const key of keys) fireEvent.keyDown(window, { key })
    fireEvent.keyDown(window, { key: 'Enter' })
    expect(onSubmit).toHaveBeenCalledWith([66])
  })

  it('moves the active note by swiping the staff', () => {
    const onSubmit = renderInput({ ...base, shown: [60], answer_length: 1 })
    const staff = screen.getByRole('group')
    staff.getBoundingClientRect = () => ({ top: 0, height: 170 }) as DOMRect
    fireEvent.pointerDown(staff, { clientX: 0, clientY: 100 })
    fireEvent.pointerMove(staff, { clientX: 0, clientY: 50 })
    fireEvent.pointerUp(staff, { clientX: 0, clientY: 50 })
    fireEvent.keyDown(window, { key: 'Enter' })
    expect(onSubmit).toHaveBeenCalledWith([67])
  })

  it('ignores keys when disabled', () => {
    const onSubmit = renderInput(base, true)
    fireEvent.keyDown(window, { key: 'ArrowUp' })
    fireEvent.keyDown(window, { key: 'Enter' })
    expect(onSubmit).not.toHaveBeenCalled()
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
