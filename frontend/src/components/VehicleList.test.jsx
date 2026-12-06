import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createVehicle, getVehicles } from '../services/vehicleApi.js'
import { getCurrentUser } from '../services/session.js'
import VehicleList from './VehicleList.jsx'

vi.mock('../services/session.js', () => ({ getCurrentUser: vi.fn() }))

vi.mock('../services/vehicleApi.js', () => ({
  getVehicles: vi.fn(),
  createVehicle: vi.fn(),
  updateVehicle: vi.fn(),
  deleteVehicle: vi.fn(),
}))

const truck = {
  _id: '1',
  registrationNumber: 'KA01AB1234',
  type: 'truck',
  status: 'active',
  odometerKm: 1000,
}

describe('VehicleList', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    getCurrentUser.mockReturnValue({ id: 'a1', role: 'admin' })
  })

  it('shows vehicles from the API', async () => {
    getVehicles.mockResolvedValue([truck])
    render(<VehicleList />)
    expect(await screen.findByText('KA01AB1234')).toBeInTheDocument()
  })

  it('shows an error when loading fails', async () => {
    getVehicles.mockRejectedValue(new Error('Request failed (502)'))
    render(<VehicleList />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Request failed (502)')
  })

  it('shows a message when there are no vehicles', async () => {
    getVehicles.mockResolvedValue([])
    render(<VehicleList />)
    expect(await screen.findByText('No vehicles yet.')).toBeInTheDocument()
  })

  it('shows the API error when saving fails', async () => {
    getVehicles.mockResolvedValue([])
    createVehicle.mockRejectedValue(new Error('Registration number already exists'))
    const user = userEvent.setup()
    render(<VehicleList />)

    await user.type(await screen.findByLabelText('Registration'), 'KA01AB1234')
    await user.type(screen.getByLabelText('Type'), 'truck')
    await user.click(screen.getByRole('button', { name: 'Save' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Registration number already exists',
    )
  })

  it('shows Edit and Delete to admins', async () => {
    getVehicles.mockResolvedValue([truck])
    render(<VehicleList />)
    await screen.findByText('KA01AB1234')
    expect(screen.getByRole('button', { name: 'Edit' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument()
  })

  it('hides Edit and Delete from managers', async () => {
    getCurrentUser.mockReturnValue({ id: 'm1', role: 'manager' })
    getVehicles.mockResolvedValue([truck])
    render(<VehicleList />)
    await screen.findByText('KA01AB1234')
    expect(screen.queryByRole('button', { name: 'Edit' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull()
  })
})
