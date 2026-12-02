import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App.jsx'
import { clearToken, getToken, setToken } from './services/apiClient.js'
import { getDashboard } from './services/dashboardApi.js'

vi.mock('./services/dashboardApi.js', () => ({
  getDashboard: vi.fn(),
}))

vi.mock('./components/VehicleList.jsx', () => ({
  default: () => <p>Vehicle list page</p>,
}))

describe('App navigation', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    setToken('test-token')
    getDashboard.mockResolvedValue({
      vehicles: { total: 0, active: 0, inactive: 0, maintenance: 0 },
      alertCounts: { overdue: 0, upcoming: 0 },
      alerts: [],
    })
  })

  afterEach(() => {
    clearToken()
  })

  it('opens on the dashboard', async () => {
    render(<App />)
    expect(await screen.findByText('Fleet overview')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Dashboard' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('switches to the vehicles page and back', async () => {
    const user = userEvent.setup()
    render(<App />)
    await screen.findByText('Fleet overview')

    await user.click(screen.getByRole('button', { name: 'Vehicles' }))
    expect(screen.getByText('Vehicle list page')).toBeInTheDocument()
    expect(screen.queryByText('Fleet overview')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Dashboard' }))
    expect(await screen.findByText('Fleet overview')).toBeInTheDocument()
  })
})

describe('App login', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    clearToken()
    getDashboard.mockResolvedValue({
      vehicles: { total: 0, active: 0, inactive: 0, maintenance: 0 },
      alertCounts: { overdue: 0, upcoming: 0 },
      alerts: [],
    })
  })

  afterEach(() => {
    clearToken()
  })

  it('shows the login page when there is no token', () => {
    render(<App />)
    expect(screen.getByText('Sign in to SmartFleet')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Dashboard' })).not.toBeInTheDocument()
  })

  it('logs out and clears the token', async () => {
    const user = userEvent.setup()
    setToken('test-token')
    render(<App />)
    await screen.findByText('Fleet overview')

    await user.click(screen.getByRole('button', { name: 'Log out' }))

    expect(screen.getByText('Sign in to SmartFleet')).toBeInTheDocument()
    expect(getToken()).toBeNull()
  })
})