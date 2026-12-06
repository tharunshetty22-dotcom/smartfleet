import { useEffect, useState } from 'react'
import { createDriver, deleteDriver, getDrivers } from '../services/driverApi.js'
import { assignDriver, getVehicles } from '../services/vehicleApi.js'
import { getCurrentUser } from '../services/session.js'

const emptyForm = { name: '', phone: '', licenceNumber: '' }

export default function DriversPage() {
  const isAdmin = getCurrentUser().role === 'admin'
  const [drivers, setDrivers] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [assigningId, setAssigningId] = useState(null)

  useEffect(() => {
    let ignore = false
    Promise.all([getDrivers(), getVehicles()])
      .then(([driverList, vehicleList]) => {
        if (ignore) return
        setDrivers(driverList)
        setVehicles(vehicleList)
      })
      .catch((err) => {
        if (!ignore) setLoadError(err.message)
      })
      .finally(() => {
        if (!ignore) setLoading(false)
      })
    return () => {
      ignore = true
    }
  }, [])

  function handleChange(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setActionError('')
    try {
      const saved = await createDriver({ ...form })
      setDrivers((list) => [saved, ...list])
      setForm(emptyForm)
    } catch (err) {
      setActionError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(driver) {
    if (!window.confirm(`Delete ${driver.name}?`)) return
    setDeletingId(driver._id)
    setActionError('')
    try {
      await deleteDriver(driver._id)
      setDrivers((list) => list.filter((d) => d._id !== driver._id))
    } catch (err) {
      setActionError(err.message)
    } finally {
      setDeletingId(null)
    }
  }

  const vehicleFor = (driver) => vehicles.find((v) => v.driver === driver._id)

  async function handleAssign(driver, newVehicleId) {
    const current = vehicleFor(driver)
    if ((current?._id ?? '') === newVehicleId) return
    setAssigningId(driver._id)
    setActionError('')
    try {
      // One driver per vehicle: free the old vehicle before taking the new one
      if (current) await assignDriver(current._id, null)
      if (newVehicleId) await assignDriver(newVehicleId, driver._id)
    } catch (err) {
      setActionError(err.message)
    }
    try {
      // Reload so the screen always matches the database, even after a failure
      setVehicles(await getVehicles())
    } catch (err) {
      setActionError(err.message)
    }
    setAssigningId(null)
  }

  if (loading) return <p>Loading drivers...</p>
  if (loadError) return <p role="alert">Could not load drivers: {loadError}</p>

  return (
    <section>
      <form onSubmit={handleSubmit}>
        <h2>Add driver</h2>
        <label>
          Name
          <input name="name" value={form.name} onChange={handleChange} required />
        </label>
        <label>
          Phone
          <input
            name="phone"
            type="tel"
            value={form.phone}
            onChange={handleChange}
            placeholder="9000000000"
            pattern="\+?[0-9]{10,15}"
            title="10 to 15 digits, with no spaces"
            required
          />
        </label>
        <label>
          Licence number
          <input
            name="licenceNumber"
            value={form.licenceNumber}
            onChange={handleChange}
            required
          />
        </label>
        <button type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save driver'}
        </button>
      </form>

      {actionError && <p role="alert">{actionError}</p>}

      <h2>Drivers</h2>
      {drivers.length === 0 ? (
        <p>No drivers yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Phone</th>
              <th>Licence</th>
              <th>Available</th>
              <th>Assigned vehicle</th>
              {isAdmin && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {drivers.map((driver) => (
              <tr key={driver._id}>
                <td>{driver.name}</td>
                <td>{driver.phone}</td>
                <td>{driver.licenceNumber}</td>
                <td>{driver.available ? 'Yes' : 'No'}</td>
                <td>
                  <select
                    aria-label={`Assigned vehicle for ${driver.name}`}
                    value={vehicleFor(driver)?._id ?? ''}
                    onChange={(event) => handleAssign(driver, event.target.value)}
                    disabled={assigningId !== null}
                  >
                    <option value="">Unassigned</option>
                    {vehicles.map((vehicle) => {
                      const takenByOther = vehicle.driver && vehicle.driver !== driver._id
                      return (
                        <option key={vehicle._id} value={vehicle._id} disabled={takenByOther}>
                          {vehicle.registrationNumber}
                          {takenByOther ? ' (assigned)' : ''}
                        </option>
                      )
                    })}
                  </select>
                </td>
                {isAdmin && <td><button
                    aria-label={`Delete ${driver.name}`}
                    onClick={() => handleDelete(driver)}
                    disabled={deletingId !== null}
                  >
                    Delete
                  </button></td>}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}