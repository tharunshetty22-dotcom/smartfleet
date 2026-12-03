import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import ManagersPage from './ManagersPage.jsx'
import { createManager } from '../services/authApi.js'

vi.mock('../services/authApi.js', () => ({ createManager: vi.fn() }))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

function fill(username, password) {
  fireEvent.change(screen.getByLabelText('New manager username'), { target: { value: username } })
  fireEvent.change(screen.getByLabelText('New manager password'), { target: { value: password } })
  fireEvent.click(screen.getByRole('button', { name: 'Add manager' }))
}

describe('ManagersPage', () => {
  it('creates a manager, shows a message and clears the form', async () => {
    createManager.mockResolvedValue({ user: { username: 'sam' } })
    render(<ManagersPage />)
    fill('sam', 'a-long-enough-password')
    expect(await screen.findByRole('status')).toBeTruthy()
    expect(screen.getByRole('status').textContent).toContain('sam')
    expect(createManager).toHaveBeenCalledWith('sam', 'a-long-enough-password')
    expect(screen.getByLabelText('New manager username').value).toBe('')
    expect(screen.getByLabelText('New manager password').value).toBe('')
  })

  it('shows the error and keeps the form when the request fails', async () => {
    createManager.mockRejectedValue(new Error('Username already exists'))
    render(<ManagersPage />)
    fill('sam', 'a-long-enough-password')
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('Username already exists')
    expect(screen.getByLabelText('New manager username').value).toBe('sam')
  })

  it('hides the password as it is typed', () => {
    render(<ManagersPage />)
    expect(screen.getByLabelText('New manager password').type).toBe('password')
  })
})
