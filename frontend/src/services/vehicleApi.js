import { request } from './apiClient'

const BASE_URL = '/api/vehicles'

const jsonOptions = (method, data) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data),
})

export const getVehicles = () => request(BASE_URL)
export const createVehicle = (data) => request(BASE_URL, jsonOptions('POST', data))
export const updateVehicle = (id, data) =>
  request(`${BASE_URL}/${id}`, jsonOptions('PUT', data))
export const deleteVehicle = (id) => request(`${BASE_URL}/${id}`, { method: 'DELETE' })
export const assignDriver = (vehicleId, driverId) =>
  request(`${BASE_URL}/${vehicleId}/driver`, jsonOptions('PUT', { driverId }))