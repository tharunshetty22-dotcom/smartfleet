import { useEffect, useState } from 'react'
import {
  getVehicles,
  createVehicle,
  updateVehicle,
  deleteVehicle,
} from '../services/vehicleApi.js'
import VehicleForm from './VehicleForm.jsx'
import { getCurrentUser } from '../services/session.js'

export default function VehicleList() {
  const isAdmin = getCurrentUser().role === 'admin'
  const [vehicles, setVehicles] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState('')
  const [editing, setEditing] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  useEffect(() => {
    let ignore = false
    getVehicles()
      .then((data) => {
        if (!ignore) setVehicles(data)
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

  async function handleSave(data) {
    if (editing) {
      const saved = await updateVehicle(editing._id, data)
      setVehicles((list) => list.map((v) => (v._id === saved._id ? saved : v)))
      setEditing((current) => (current?._id === saved._id ? null : current))
    } else {
      const saved = await createVehicle(data)
      setVehicles((list) => [saved, ...list])
    }
  }

  async function handleDelete(vehicle) {
    if (!window.confirm(`Delete ${vehicle.registrationNumber}?`)) return
    setDeletingId(vehicle._id)
    setActionError('')
    try {
      await deleteVehicle(vehicle._id)
      setVehicles((list) => list.filter((v) => v._id !== vehicle._id))
      setEditing((current) => (current?._id === vehicle._id ? null : current))
    } catch (err) {
      setActionError(err.message)
    } finally {
      setDeletingId(null)
    }
  }

  if (loading) return <p>Loading vehicles...</p>
  if (loadError) return <p role="alert">Could not load vehicles: {loadError}</p>

  return (
    <>
      <VehicleForm
        key={editing?._id ?? 'new'}
        vehicle={editing}
        onSave={handleSave}
        onCancel={() => setEditing(null)}
      />
      {actionError && <p role="alert">{actionError}</p>}
      {vehicles.length === 0 ? (
        <p>No vehicles yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Registration</th>
              <th>Type</th>
              <th>Status</th>
              <th>Odometer (km)</th>
              {isAdmin && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {vehicles.map((vehicle) => (
              <tr key={vehicle._id}>
                <td>{vehicle.registrationNumber}</td>
                <td>{vehicle.type}</td>
                <td>{vehicle.status}</td>
                <td>{vehicle.odometerKm}</td>
                {isAdmin && <td><button onClick={() => setEditing(vehicle)} disabled={deletingId !== null}>
                    Edit
                  </button>
                  <button onClick={() => handleDelete(vehicle)} disabled={deletingId !== null}>
                    Delete
                  </button></td>}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}