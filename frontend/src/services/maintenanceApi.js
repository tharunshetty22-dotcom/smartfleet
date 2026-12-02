const BASE_URL = '/api/maintenance'

async function request(url, options) {
  const response = await fetch(url, options)
  if (response.status === 204) return null

  const body = await response.json().catch(() => null)

  if (!response.ok) {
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

const jsonOptions = (method, data) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(data),
})

export const getMaintenance = () => request(BASE_URL)
export const createMaintenance = (data) => request(BASE_URL, jsonOptions('POST', data))
export const updateMaintenance = (id, data) =>
  request(`${BASE_URL}/${id}`, jsonOptions('PUT', data))