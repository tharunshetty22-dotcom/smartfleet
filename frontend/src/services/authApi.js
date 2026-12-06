import { request } from './apiClient'

export const login = (username, password) =>
  request('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })

export const createManager = (username, password, role) =>
  request('/api/auth/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password, role }),
  })

export const listManagers = () => request('/api/auth/users')

export const deleteManager = (id) => request('/api/auth/users/' + id, { method: 'DELETE' })
