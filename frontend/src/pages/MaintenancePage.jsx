import { useEffect, useState } from 'react'
import {
  createMaintenance,
  getMaintenance,
  updateMaintenance,
} from '../services/maintenanceApi.js'
import { getVehicles } from '../services/vehicleApi.js'
import { getCurrentUser } from '../services/session.js'

const emptyForm = { vehicle: '', serviceType: '', dueDate: '', dueOdometerKm: '' }

function todayLocal() {
  const d = new Date()
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

// The API wants the full record with plain YYYY-MM-DD dates, not the stored timestamps
function completedPayload(record) {
  const payload = {
    vehicle: record.vehicle,
    serviceType: record.serviceType,
    completedAt: todayLocal(),
  }
  if (record.dueDate) payload.dueDate = record.dueDate.slice(0, 10)
  if (record.dueOdometerKm !== undefined) payload.dueOdometerKm = record.dueOdometerKm
  if (record.cost !== undefined) payload.cost = record.cost
  if (record.notes) payload.notes = record.notes
  return payload
}

export default function MaintenancePage() {
  const isAdmin = getCurrentUser().role === 'admin'
  const [records, setRecords] = useState([])
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [saving, setSaving] = useState(false)
  const [completingId, setCompletingId] = useState(null)

  useEffect(() => {
    let ignore = false
    Promise.all([getMaintenance(), getVehicles()])
      .then(([recordList, vehicleList]) => {
        if (ignore) return
        setRecords(recordList)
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
    setActionError('')
    if (!form.dueDate && form.dueOdometerKm === '') {
      setActionError('Enter a due date or a due odometer reading')
      return
    }
    const payload = { vehicle: form.vehicle, serviceType: form.serviceType }
    if (form.dueDate) payload.dueDate = form.dueDate
    if (form.dueOdometerKm !== '') payload.dueOdometerKm = Number(form.dueOdometerKm)

    setSaving(true)
    try {
      const saved = await createMaintenance(payload)
      setRecords((list) => [saved, ...list])
      setForm(emptyForm)
    } catch (err) {
      setActionError(err.message)
    } finally {
      setSaving(false)
    }
  }

  async function handleComplete(record) {
    setCompletingId(record._id)
    setActionError('')
    try {
      const updated = await updateMaintenance(record._id, completedPayload(record))
      setRecords((list) => list.map((r) => (r._id === record._id ? updated : r)))
    } catch (err) {
      setActionError(err.message)
    } finally {
      setCompletingId(null)
    }
  }

  if (loading) return <p>Loading maintenance...</p>
  if (loadError) return <p role="alert">Could not load maintenance: {loadError}</p>

  const registrationFor = (record) =>
    vehicles.find((v) => v._id === record.vehicle)?.registrationNumber ?? 'Unknown vehicle'

  return (
    <section>
      <form onSubmit={handleSubmit}>
        <h2>Add maintenance</h2>
        {vehicles.length === 0 && <p>Add a vehicle first: every record needs a vehicle.</p>}
        <label>
          Vehicle
          <select name="vehicle" value={form.vehicle} onChange={handleChange} required>
            <option value="">Select a vehicle</option>
            {vehicles.map((vehicle) => (
              <option key={vehicle._id} value={vehicle._id}>
                {vehicle.registrationNumber}
              </option>
            ))}
          </select>
        </label>
        <label>
          Service type
          <input
            name="serviceType"
            value={form.serviceType}
            onChange={handleChange}
            required
          />
        </label>
        <label>
          Due date
          <input name="dueDate" type="date" value={form.dueDate} onChange={handleChange} />
        </label>
        <label>
          Due odometer (km)
          <input
            name="dueOdometerKm"
            type="number"
            min="0"
            value={form.dueOdometerKm}
            onChange={handleChange}
          />
        </label>
        <button type="submit" disabled={saving || vehicles.length === 0}>
          {saving ? 'Saving...' : 'Add record'}
        </button>
      </form>

      {actionError && <p role="alert">{actionError}</p>}

      <h2>Maintenance records</h2>
      {records.length === 0 ? (
        <p>No maintenance records yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Vehicle</th>
              <th>Service</th>
              <th>Due date</th>
              <th>Due odometer (km)</th>
              <th>Status</th>
              {isAdmin && <th>Actions</th>}
            </tr>
          </thead>
                    <tbody>
            {records.map((record) => (
              <tr key={record._id}>
                <td>{registrationFor(record)}</td>
                <td>{record.serviceType}</td>
                <td>{record.dueDate ? record.dueDate.slice(0, 10) : '-'}</td>
                <td>{record.dueOdometerKm ?? '-'}</td>
                <td>
                  {record.completedAt
                    ? `Completed ${record.completedAt.slice(0, 10)}`
                    : 'Pending'}
                </td>
                {isAdmin && <td>
                  {!record.completedAt && (
                    <button
                      aria-label={`Mark complete: ${record.serviceType}`}
                      onClick={() => handleComplete(record)}
                      disabled={completingId !== null}
                    >
                      Mark complete
                    </button>
                  )}
                </td>}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}