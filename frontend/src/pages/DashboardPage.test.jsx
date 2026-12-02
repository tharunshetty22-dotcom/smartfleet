import { render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getDashboard } from '../services/dashboardApi.js'
import DashboardPage from './DashboardPage.jsx'

vi.mock('../services/dashboardApi.js', () => ({
  getDashboard: vi.fn(),
}))

const upcomingInsurance = {
  type: 'insurance',
  severity: 'upcoming',
  vehicleId: 'v1',
  registrationNumber: 'KA01AB1234',
  message: 'Insurance due in 10 days',
}

const overdueService = {
  type: 'maintenance-date',
  severity: 'overdue',
  vehicleId: 'v2',
  maintenanceId: 'm1',
  registrationNumber: 'KA02CD5678',
  message: 'Oil change overdue by 3 days',
}

const dashboard = (alerts) => ({
  vehicles: { total: 5, active: 3, inactive: 1, maintenance: 1 },
  alertCounts: {
    overdue: alerts.filter((a) => a.severity === 'overdue').length,
    upcoming: alerts.filter((a) => a.severity === 'upcoming').length,
  },
  alerts,
})

describe('DashboardPage', () => {
  beforeEach(() => vi.resetAllMocks())

  it('shows vehicle and alert counts', async () => {
    getDashboard.mockResolvedValue(dashboard([upcomingInsurance, overdueService]))
    render(<DashboardPage />)

    const expected = {
      'Total vehicles': '5',
      'Active vehicles': '3',
      'Inactive vehicles': '1',
      'Vehicles in maintenance': '1',
      'Overdue alerts': '1',
      'Upcoming alerts': '1',
    }
    for (const [label, value] of Object.entries(expected)) {
      const group = await screen.findByRole('group', { name: label })
      expect(within(group).getByText(value)).toBeInTheDocument()
    }
  })

  it('lists overdue alerts before upcoming ones', async () => {
    getDashboard.mockResolvedValue(dashboard([upcomingInsurance, overdueService]))
    render(<DashboardPage />)

    await screen.findByText('Oil change overdue by 3 days')
    const rows = screen.getAllByRole('row') // first row is the header
    expect(rows[1]).toHaveTextContent('Oil change overdue by 3 days')
    expect(rows[2]).toHaveTextContent('Insurance due in 10 days')
  })

  it('shows a message when there are no alerts', async () => {
    getDashboard.mockResolvedValue(dashboard([]))
    render(<DashboardPage />)
    expect(await screen.findByText('No alerts. Everything is on schedule.')).toBeInTheDocument()
  })

  it('shows an error when loading fails', async () => {
    getDashboard.mockRejectedValue(new Error('Request failed (502)'))
    render(<DashboardPage />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Request failed (502)')
  })
})