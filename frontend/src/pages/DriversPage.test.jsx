import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createDriver, deleteDriver, getDrivers } from '../services/driverApi.js'
import { getVehicles } from '../services/vehicleApi.js'
import DriversPage from './DriversPage.jsx'

vi.mock('../services/driverApi.js', () => ({
  getDrivers: vi.fn(),
  createDriver: vi.fn(),
  deleteDriver: vi.fn(),
}))

vi.mock('../services/vehicleApi.js', () => ({
  getVehicles: vi.fn(),
}))

const asha = {
  _id: 'd1',
  name: 'Asha Rao',
  phone: '9000000001',
  licenceNumber: 'LIC1',
  available: true,
}
const ravi = {
  _id: 'd2',
  name: 'Ravi Kumar',
  phone: '9000000002',
  licenceNumber: 'LIC2',
  available: false,
}
const truck = { _id: 'v1', registrationNumber: 'KA01AB1234', driver: 'd1' }
const van = { _id: 'v2', registrationNumber: 'KA02CD5678' }

describe('DriversPage', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    getDrivers.mockResolvedValue([asha, ravi])
    getVehicles.mockResolvedValue([truck, van])
  })

  afterEach(() => vi.restoreAllMocks())

  it('shows each driver with the assigned vehicle', async () => {
    render(<DriversPage />)
    const ashaRow = (await screen.findByText('Asha Rao')).closest('tr')
    expect(ashaRow).toHaveTextContent('KA01AB1234')
    const raviRow = screen.getByText('Ravi Kumar').closest('tr')
    expect(raviRow).toHaveTextContent('Unassigned')
  })

  it('adds a driver and clears the form', async () => {
    getDrivers.mockResolvedValue([])
    createDriver.mockResolvedValue({
      _id: 'd3',
      name: 'New Driver',
      phone: '9000000003',
      licenceNumber: 'LIC3',
      available: true,
    })
    const user = userEvent.setup()
    render(<DriversPage />)

    await user.type(await screen.findByLabelText('Name'), 'New Driver')
    await user.type(screen.getByLabelText('Phone'), '9000000003')
    await user.type(screen.getByLabelText('Licence number'), 'LIC3')
    await user.click(screen.getByRole('button', { name: 'Save driver' }))

    expect(await screen.findByText('LIC3')).toBeInTheDocument()
    expect(createDriver).toHaveBeenCalledWith({
      name: 'New Driver',
      phone: '9000000003',
      licenceNumber: 'LIC3',
    })
    expect(screen.getByLabelText('Name')).toHaveValue('')
  })

  it('shows the API error when adding fails', async () => {
    getDrivers.mockResolvedValue([])
    createDriver.mockRejectedValue(new Error('Licence number already exists'))
    const user = userEvent.setup()
    render(<DriversPage />)

    await user.type(await screen.findByLabelText('Name'), 'New Driver')
    await user.type(screen.getByLabelText('Phone'), '9000000003')
    await user.type(screen.getByLabelText('Licence number'), 'LIC1')
    await user.click(screen.getByRole('button', { name: 'Save driver' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Licence number already exists')
  })

  it('deletes a driver after confirmation', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    deleteDriver.mockResolvedValue(null)
    const user = userEvent.setup()
    render(<DriversPage />)

    await user.click(await screen.findByRole('button', { name: 'Delete Ravi Kumar' }))

    await waitFor(() => expect(screen.queryByText('Ravi Kumar')).not.toBeInTheDocument())
    expect(deleteDriver).toHaveBeenCalledWith('d2')
  })

  it('keeps the driver when the user cancels the delete', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    const user = userEvent.setup()
    render(<DriversPage />)

    await user.click(await screen.findByRole('button', { name: 'Delete Ravi Kumar' }))

    expect(deleteDriver).not.toHaveBeenCalled()
    expect(screen.getByText('Ravi Kumar')).toBeInTheDocument()
  })

  it('shows the API error when deleting an assigned driver fails', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    deleteDriver.mockRejectedValue(new Error('Driver is assigned to a vehicle. Unassign first.'))
    const user = userEvent.setup()
    render(<DriversPage />)

    await user.click(await screen.findByRole('button', { name: 'Delete Asha Rao' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Unassign first')
    expect(screen.getByText('Asha Rao')).toBeInTheDocument()
  })

  it('shows an error when loading fails', async () => {
    getDrivers.mockRejectedValue(new Error('Request failed (502)'))
    render(<DriversPage />)
    expect(await screen.findByRole('alert')).toHaveTextContent('Request failed (502)')
  })
})