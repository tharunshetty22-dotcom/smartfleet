const TOKEN_KEY = 'smartfleet_token'

let onUnauthorized = null

export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function setToken(token) {
  try {
    localStorage.setItem(TOKEN_KEY, token)
  } catch {
    // storage unavailable: the user will simply log in again next time
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY)
  } catch {
    // storage unavailable: nothing to clear
  }
}

// App.jsx will register a function here that shows the login page
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler
}

export async function request(url, options = {}) {
  const token = getToken()
  const headers = { ...options.headers }
  if (token) headers.Authorization = `Bearer ${token}`

  const response = await fetch(url, { ...options, headers })
  if (response.status === 204) return null

  const body = await response.json().catch(() => null)

  if (!response.ok) {
    // A 401 while holding a token means it expired or is invalid
    if (response.status === 401 && token) {
      clearToken()
      if (onUnauthorized) onUnauthorized()
    }
    let message =
      typeof body?.error === 'string' ? body.error : `Request failed (${response.status})`
    if (Array.isArray(body?.details)) {
      message += ': ' + body.details.map((d) => `${d.field} - ${d.message}`).join(', ')
    }
    throw new Error(message)
  }
  if (body === null) throw new Error('Invalid response from server')
  return body
}