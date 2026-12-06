import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createDriver, deleteDriver, getDrivers } from '../services/driverApi.js'
import { assignDriver, getVehicles } from '../services/vehicleApi.js'
import { getCurrentUser } from '../services/session.js'
import DriversPage from './DriversPage.jsx'

vi.mock('../services/session.js', () => ({ getCurrentUser: vi.fn() }))

vi.mock('../services/driverApi.js', () => ({
  getDrivers: vi.fn(),
  createDriver: vi.fn(),
  deleteDriver: vi.fn(),
}))

vi.mock('../services/vehicleApi.js', () => ({
  getVehicles: vi.fn(),
  assignDriver: vi.fn(),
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
    getCurrentUser.mockReturnValue({ id: 'a1', role: 'admin' })
    getDrivers.mockResolvedValue([asha, ravi])
    getVehicles.mockResolvedValue([truck, van])
  })

  afterEach(() => vi.restoreAllMocks())

  it('shows each driver with the assigned vehicle selected', async () => {
    render(<DriversPage />)
    const ashaSelect = await screen.findByLabelText('Assigned vehicle for Asha Rao')
    expect(ashaSelect).toHaveValue('v1')
    expect(screen.getByLabelText('Assigned vehicle for Ravi Kumar')).toHaveValue('')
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

  it('assigns a free vehicle to a driver', async () => {
    getVehicles
      .mockResolvedValueOnce([truck, van])
      .mockResolvedValueOnce([truck, { ...van, driver: 'd2' }])
    assignDriver.mockResolvedValue({})
    const user = userEvent.setup()
    render(<DriversPage />)

    const raviSelect = await screen.findByLabelText('Assigned vehicle for Ravi Kumar')
    await user.selectOptions(raviSelect, 'v2')

    await waitFor(() => expect(raviSelect).toHaveValue('v2'))
    expect(assignDriver).toHaveBeenCalledTimes(1)
    expect(assignDriver).toHaveBeenCalledWith('v2', 'd2')
  })

  it('unassigns a driver', async () => {
    getVehicles
      .mockResolvedValueOnce([truck, van])
      .mockResolvedValueOnce([{ _id: 'v1', registrationNumber: 'KA01AB1234' }, van])
    assignDriver.mockResolvedValue({})
    const user = userEvent.setup()
    render(<DriversPage />)

    const ashaSelect = await screen.findByLabelText('Assigned vehicle for Asha Rao')
    await user.selectOptions(ashaSelect, within(ashaSelect).getByRole('option', { name: 'Unassigned' }))

    await waitFor(() => expect(ashaSelect).toHaveValue(''))
    expect(assignDriver).toHaveBeenCalledTimes(1)
    expect(assignDriver).toHaveBeenCalledWith('v1', null)
  })

  it('moves a driver by freeing the old vehicle first', async () => {
    getVehicles
      .mockResolvedValueOnce([truck, van])
      .mockResolvedValueOnce([{ _id: 'v1', registrationNumber: 'KA01AB1234' }, { ...van, driver: 'd1' }])
    assignDriver.mockResolvedValue({})
    const user = userEvent.setup()
    render(<DriversPage />)

    const ashaSelect = await screen.findByLabelText('Assigned vehicle for Asha Rao')
    await user.selectOptions(ashaSelect, 'v2')

    await waitFor(() => expect(ashaSelect).toHaveValue('v2'))
    expect(assignDriver).toHaveBeenNthCalledWith(1, 'v1', null)
    expect(assignDriver).toHaveBeenNthCalledWith(2, 'v2', 'd1')
  })

  it('disables a vehicle that belongs to another driver', async () => {
    render(<DriversPage />)
    const raviSelect = await screen.findByLabelText('Assigned vehicle for Ravi Kumar')
    expect(within(raviSelect).getByRole('option', { name: 'KA01AB1234 (assigned)' })).toBeDisabled()
    expect(within(raviSelect).getByRole('option', { name: 'KA02CD5678' })).toBeEnabled()
  })

  it('shows the API error when assigning fails and keeps the old value', async () => {
    assignDriver.mockRejectedValue(new Error('Vehicle already has a driver'))
    const user = userEvent.setup()
    render(<DriversPage />)

    const raviSelect = await screen.findByLabelText('Assigned vehicle for Ravi Kumar')
    await user.selectOptions(raviSelect, 'v2')

    expect(await screen.findByRole('alert')).toHaveTextContent('Vehicle already has a driver')
    expect(raviSelect).toHaveValue('')
  })

  it('shows Delete to admins', async () => {
    render(<DriversPage />)
    expect(await screen.findByRole('button', { name: 'Delete Ravi Kumar' })).toBeInTheDocument()
  })

  it('hides Delete from managers but keeps assignment', async () => {
    getCurrentUser.mockReturnValue({ id: 'm1', role: 'manager' })
    render(<DriversPage />)
    expect(await screen.findByLabelText('Assigned vehicle for Ravi Kumar')).toBeInTheDocument()
    expect(screen.queryAllByRole('button', { name: /^Delete/ })).toHaveLength(0)
  })
})
