import { request } from './apiClient'

const BASE_URL = '/api/maintenance'

const jsonOptions = (method, data) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data),
})

export const getMaintenance = () => request(BASE_URL)
export const createMaintenance = (data) => request(BASE_URL, jsonOptions('POST', data))
export const updateMaintenance = (id, data) =>
  request(`${BASE_URL}/${id}`, jsonOptions('PUT', data))