import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, cleanup } from '@testing-library/react'
import ManagersPage from './ManagersPage.jsx'
import { createManager, deleteManager, listManagers } from '../services/authApi.js'

vi.mock('../services/authApi.js', () => ({ createManager: vi.fn(), deleteManager: vi.fn(), listManagers: vi.fn() }))
vi.mock('../services/session.js', () => ({ getCurrentUser: () => ({ id: 'me-id', role: 'admin' }) }))

const people = [{ _id: 'me-id', username: 'boss', role: 'admin' }, { _id: 'w-id', username: 'worker', role: 'manager' }]

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

function fill(username, password) {
  fireEvent.change(screen.getByLabelText('New account username'), { target: { value: username } })
  fireEvent.change(screen.getByLabelText('New account password'), { target: { value: password } })
  fireEvent.click(screen.getByRole('button', { name: 'Add account' }))
}

describe('ManagersPage', () => {
  it('lists accounts and marks your own', async () => {
    listManagers.mockResolvedValue({ users: people })
    render(<ManagersPage />)
    expect(await screen.findByText('worker')).toBeTruthy()
    expect(screen.getByText('You')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Delete boss' })).toBeNull()
  })

  it('creates an account with the chosen role and refreshes the list', async () => {
    listManagers.mockResolvedValue({ users: people })
    createManager.mockResolvedValue({ user: { username: 'sam', role: 'admin' } })
    render(<ManagersPage />)
    await screen.findByText('worker')
    fireEvent.change(screen.getByLabelText('Role'), { target: { value: 'admin' } })
    fill('sam', 'a-long-enough-password')
    expect((await screen.findByRole('status')).textContent).toContain('sam')
    expect(createManager).toHaveBeenCalledWith('sam', 'a-long-enough-password', 'admin')
    expect(listManagers).toHaveBeenCalledTimes(2)
    expect(screen.getByLabelText('New account username').value).toBe('')
  })

  it('deletes an account after confirming', async () => {
    listManagers.mockResolvedValue({ users: people })
    deleteManager.mockResolvedValue(null)
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<ManagersPage />)
    fireEvent.click(await screen.findByRole('button', { name: 'Delete worker' }))
    expect((await screen.findByRole('status')).textContent).toContain('deleted')
    expect(deleteManager).toHaveBeenCalledWith('w-id')
  })

  it('does not delete when the confirmation is cancelled', async () => {
    listManagers.mockResolvedValue({ users: people })
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    render(<ManagersPage />)
    fireEvent.click(await screen.findByRole('button', { name: 'Delete worker' }))
    expect(deleteManager).not.toHaveBeenCalled()
  })

  it('shows an error when creating fails', async () => {
    listManagers.mockResolvedValue({ users: people })
    createManager.mockRejectedValue(new Error('Username already exists'))
    render(<ManagersPage />)
    await screen.findByText('worker')
    fill('sam', 'a-long-enough-password')
    expect((await screen.findByRole('alert')).textContent).toContain('already exists')
  })
})
