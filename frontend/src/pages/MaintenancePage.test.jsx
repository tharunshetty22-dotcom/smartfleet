import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createMaintenance,
  getMaintenance,
  updateMaintenance,
} from '../services/maintenanceApi.js'
import { getVehicles } from '../services/vehicleApi.js'
import { getCurrentUser } from '../services/session.js'
import MaintenancePage from './MaintenancePage.jsx'

vi.mock('../services/session.js', () => ({ getCurrentUser: vi.fn() }))

vi.mock('../services/maintenanceApi.js', () => ({
  getMaintenance: vi.fn(),
  createMaintenance: vi.fn(),
  updateMaintenance: vi.fn(),
}))

vi.mock('../services/vehicleApi.js', () => ({
  getVehicles: vi.fn(),
}))

const truck = { _id: 'v1', registrationNumber: 'KA01AB1234' }
const van = { _id: 'v2', registrationNumber: 'KA02CD5678' }
const pending = {
  _id: 'm1',
  vehicle: 'v1',
  serviceType: 'Oil change',
  dueDate: '2027-03-31T00:00:00.000Z',
}
const done = {
  _id: 'm2',
  vehicle: 'v2',
  serviceType: 'Brake check',
  completedAt: '2026-11-01T00:00:00.000Z',
}

describe('MaintenancePage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    getCurrentUser.mockReturnValue({ id: 'a1', role: 'admin' })
    getMaintenance.mockResolvedValue([pending, done])
    getVehicles.mockResolvedValue([truck, van])
  })

  it('shows each record with its vehicle and status', async () => {
    render(<MaintenancePage />)
    const oilRow = (await screen.findByText('Oil change')).closest('tr')
    expect(oilRow).toHaveTextContent('KA01AB1234')
    expect(oilRow).toHaveTextContent('2027-03-31')
    expect(oilRow).toHaveTextContent('Pending')
    const brakeRow = screen.getByText('Brake check').closest('tr')
    expect(brakeRow).toHaveTextContent('KA02CD5678')
    expect(brakeRow).toHaveTextContent('Completed 2026-11-01')
  })

  it('adds a record', async () => {
    getMaintenance.mockResolvedValue([])
    createMaintenance.mockResolvedValue({
      _id: 'm3',
      vehicle: 'v1',
      serviceType: 'Tyre rotation',
      dueOdometerKm: 5000,
    })
    const user = userEvent.setup()
    render(<MaintenancePage />)

    await user.selectOptions(await screen.findByLabelText('Vehicle'), 'v1')
    await user.type(screen.getByLabelText('Service type'), 'Tyre rotation')
    await user.type(screen.getByLabelText('Due odometer (km)'), '5000')
    await user.click(screen.getByRole('button', { name: 'Add record' }))

    expect(await screen.findByText('Tyre rotation')).toBeInTheDocument()
    expect(createMaintenance).toHaveBeenCalledWith({
      vehicle: 'v1',
      serviceType: 'Tyre rotation',
      dueOdometerKm: 5000,
    })
  })

  it('asks for a due date or odometer before sending', async () => {
    const user = userEvent.setup()
    render(<MaintenancePage />)

    await user.selectOptions(await screen.findByLabelText('Vehicle'), 'v1')
    await user.type(screen.getByLabelText('Service type'), 'Inspection')
    await user.click(screen.getByRole('button', { name: 'Add record' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('due date or a due odometer')
    expect(createMaintenance).not.toHaveBeenCalled()
  })

  it('shows the API error when adding fails', async () => {
    createMaintenance.mockRejectedValue(new Error('Vehicle not found'))
    const user = userEvent.setup()
    render(<MaintenancePage />)

    await user.selectOptions(await screen.findByLabelText('Vehicle'), 'v1')
    await user.type(screen.getByLabelText('Service type'), 'Inspection')
    await user.type(screen.getByLabelText('Due odometer (km)'), '9000')
    await user.click(screen.getByRole('button', { name: 'Add record' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Vehicle not found')
  })

  it('marks a record complete with a clean payload', async () => {
    updateMaintenance.mockResolvedValue({ ...pending, completedAt: '2026-12-02T00:00:00.000Z' })
    const user = userEvent.setup()
    render(<MaintenancePage />)

    await user.click(await screen.findByRole('button', { name: 'Mark complete: Oil change' }))

    expect(updateMaintenance).toHaveBeenCalledTimes(1)
    const [id, payload] = updateMaintenance.mock.calls[0]
    expect(id).toBe('m1')
    expect(payload).toEqual({
      vehicle: 'v1',
      serviceType: 'Oil change',
      dueDate: '2027-03-31',
      completedAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    })
    await waitFor(() =>
      expect(screen.getByText('Oil change').closest('tr')).toHaveTextContent('Completed'),
    )
  })

  it('has no complete button on a finished record', async () => {
    render(<MaintenancePage />)
    const brakeRow = (await screen.findByText('Brake check')).closest('tr')
    expect(within(brakeRow).queryByRole('button')).not.toBeInTheDocument()
  })

  it('tells the user to add a vehicle first', async () => {
    getMaintenance.mockResolvedValue([])
    getVehicles.mockResolvedValue([])
    render(<MaintenancePage />)
    expect(await screen.findByText(/Add a vehicle first/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add record' })).toBeDisabled()
  })

  it('shows an error when loading fails', async () => {
    getMaintenance.mockRejectedValue(new Error('Request failed (502)'))
    render(<MaintenancePage />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Request failed (502)')
  })

  it('shows Mark complete to admins', async () => {
    render(<MaintenancePage />)
    expect(await screen.findByRole('button', { name: 'Mark complete: Oil change' })).toBeInTheDocument()
  })

  it('hides Mark complete from managers but keeps the add form', async () => {
    getCurrentUser.mockReturnValue({ id: 'm1', role: 'manager' })
    render(<MaintenancePage />)
    await screen.findByText('Oil change')
    expect(screen.queryByRole('button', { name: /Mark complete/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Add record' })).toBeInTheDocument()
  })
})
