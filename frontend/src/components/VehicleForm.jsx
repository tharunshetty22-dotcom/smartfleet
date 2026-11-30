import { useState } from 'react'

const toValues = (vehicle) => ({
  registrationNumber: vehicle?.registrationNumber ?? '',
  type: vehicle?.type ?? '',
  status: vehicle?.status ?? 'active',
  odometerKm: vehicle?.odometerKm ?? 0,
  insuranceExpiry: vehicle?.insuranceExpiry?.slice(0, 10) ?? '',
  emissionsExpiry: vehicle?.emissionsExpiry?.slice(0, 10) ?? '',
})

export default function VehicleForm({ vehicle, onSave, onCancel }) {
  const [values, setValues] = useState(() => toValues(vehicle))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')

    // Empty dates are left out because the API rejects empty strings
    const { insuranceExpiry, emissionsExpiry, ...data } = values
    data.odometerKm = Number(data.odometerKm)
    if (insuranceExpiry) data.insuranceExpiry = insuranceExpiry
    if (emissionsExpiry) data.emissionsExpiry = emissionsExpiry

    try {
      await onSave(data)
      if (!vehicle) setValues(toValues())
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>{vehicle ? 'Edit vehicle' : 'Add vehicle'}</h2>
      <label>
        Registration
        <input name="registrationNumber" value={values.registrationNumber} onChange={handleChange} required />
      </label>
      <label>
        Type
        <input name="type" value={values.type} onChange={handleChange} required />
      </label>
      <label>
        Status
        <select name="status" value={values.status} onChange={handleChange}>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="maintenance">Maintenance</option>
        </select>
      </label>
      <label>
        Odometer (km)
        <input name="odometerKm" type="number" min="0" step="any" value={values.odometerKm} onChange={handleChange} required />
      </label>
      <label>
        Insurance expiry
        <input name="insuranceExpiry" type="date" value={values.insuranceExpiry} onChange={handleChange} />
      </label>
      <label>
        Emissions expiry
        <input name="emissionsExpiry" type="date" value={values.emissionsExpiry} onChange={handleChange} />
      </label>
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={saving}>
        {saving ? 'Saving...' : 'Save'}
      </button>
      {vehicle && (
        <button type="button" onClick={onCancel} disabled={saving}>
          Cancel
        </button>
      )}
    </form>
  )
}