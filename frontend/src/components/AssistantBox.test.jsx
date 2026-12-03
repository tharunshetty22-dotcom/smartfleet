import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import AssistantBox from './AssistantBox.jsx'
import { askAssistant } from '../services/aiApi.js'

vi.mock('../services/aiApi.js', () => ({ askAssistant: vi.fn() }))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

function ask(text) {
  fireEvent.change(screen.getByLabelText('Your question'), { target: { value: text } })
  fireEvent.click(screen.getByRole('button', { name: 'Ask' }))
}

describe('AssistantBox', () => {
  it('shows the answer and its source', async () => {
    askAssistant.mockResolvedValue({ answer: 'One vehicle is overdue.', source: 'groq' })
    render(<AssistantBox />)
    ask('Which vehicles need attention?')
    expect(await screen.findByText('One vehicle is overdue.')).toBeTruthy()
    expect(screen.getByText('Source: groq')).toBeTruthy()
    expect(askAssistant).toHaveBeenCalledWith('Which vehicles need attention?')
  })

  it('labels a mock answer as not from an AI model', async () => {
    askAssistant.mockResolvedValue({ answer: 'Summary.', source: 'mock' })
    render(<AssistantBox />)
    ask('Hello')
    expect(await screen.findByText('Source: Mock (not from an AI model)')).toBeTruthy()
  })

  it('labels a fallback answer', async () => {
    askAssistant.mockResolvedValue({ answer: 'Summary.', source: 'fallback' })
    render(<AssistantBox />)
    ask('Hello')
    expect(await screen.findByText('Source: Fallback summary (AI unavailable)')).toBeTruthy()
  })

  it('shows an error when the request fails', async () => {
    askAssistant.mockRejectedValue(new Error('boom'))
    render(<AssistantBox />)
    ask('Hello')
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('boom')
  })

  it('does not send an empty question', () => {
    render(<AssistantBox />)
    fireEvent.click(screen.getByRole('button', { name: 'Ask' }))
    expect(askAssistant).not.toHaveBeenCalled()
  })
})
