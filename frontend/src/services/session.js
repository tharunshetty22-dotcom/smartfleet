import { getToken } from './apiClient.js'

// Reads who is logged in from the token. For showing or hiding buttons only:
// the server checks the role on every request.
export function getCurrentUser() {
  try {
    const payload = getToken().split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const { sub, role } = JSON.parse(atob(payload))
    return { id: sub ?? null, role: role ?? null }
  } catch {
    return { id: null, role: null }
  }
}
