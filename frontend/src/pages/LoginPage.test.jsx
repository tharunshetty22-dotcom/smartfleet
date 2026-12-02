import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LoginPage from './LoginPage.jsx'
import { login } from '../services/authApi.js'
import { setToken } from '../services/apiClient.js'

vi.mock('../services/authApi.js', () => ({ login: vi.fn() }))
vi.mock('../services/apiClient.js', () => ({ setToken: vi.fn() }))

async function fillAndSubmit(user, username, password) {
  await user.type(screen.getByLabelText('Username'), username)
  await user.type(screen.getByLabelText('Password'), password)
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
}

describe('LoginPage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('shows the error and does not log in when the password is wrong', async () => {
    login.mockRejectedValue(new Error('Invalid username or password'))
    const onLoggedIn = vi.fn()
    const user = userEvent.setup()
    render(<LoginPage onLoggedIn={onLoggedIn} />)

    await fillAndSubmit(user, 'manager', 'wrong-password')

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid username or password')
    expect(setToken).not.toHaveBeenCalled()
    expect(onLoggedIn).not.toHaveBeenCalled()
  })

  it('stores the token and calls onLoggedIn when the login works', async () => {
    login.mockResolvedValue({ token: 'test-token' })
    const onLoggedIn = vi.fn()
    const user = userEvent.setup()
    render(<LoginPage onLoggedIn={onLoggedIn} />)

    await fillAndSubmit(user, 'manager', 'correct-password')

    expect(login).toHaveBeenCalledWith('manager', 'correct-password')
    expect(setToken).toHaveBeenCalledWith('test-token')
    expect(onLoggedIn).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('alert')).toBeNull()
  })
})