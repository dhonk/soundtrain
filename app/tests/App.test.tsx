import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from '@/App.tsx'

describe('App', () => {
  it('renders the header wordmark and main area', () => {
    render(<App />)
    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'soundtrain' })).toBeInTheDocument()
    expect(screen.getByRole('main')).toBeInTheDocument()
  })
})
