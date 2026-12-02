export async function getDashboard() {
  const response = await fetch('/api/dashboard')
  const body = await response.json().catch(() => null)

  if (!response.ok) {
    const message =
      typeof body?.error === 'string' ? body.error : `Request failed (${response.status})`
    throw new Error(message)
  }
  if (body === null) throw new Error('Invalid response from server')
  return body
}
