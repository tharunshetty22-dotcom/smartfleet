import { request } from './apiClient'

const BASE_URL = '/api/drivers'

const jsonOptions = (method, data) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data),
})

export const getDrivers = () => request(BASE_URL)
export const createDriver = (data) => request(BASE_URL, jsonOptions('POST', data))
export const deleteDriver = (id) => request(`${BASE_URL}/${id}`, { method: 'DELETE' })