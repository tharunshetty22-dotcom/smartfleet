import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { request, getToken, setToken, setUnauthorizedHandler } from './apiClient'

const jsonResponse = (status, body) => ({
  ok: status >= 200 && status < 300,
  status,
  json: () => Promise.resolve(body),
})

const mockFetch = (response) => {
  const fn = vi.fn().mockResolvedValue(response)
  vi.stubGlobal('fetch', fn)
  return fn
}

beforeEach(() => {
  localStorage.clear()
  setUnauthorizedHandler(null)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('request', () => {
  it('sends no Authorization header when there is no token', async () => {
    const fetchMock = mockFetch(jsonResponse(200, { ok: true }))
    await request('/api/test')
    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBeUndefined()
  })

  it('sends the stored token and keeps the other headers', async () => {
    setToken('abc123')
    const fetchMock = mockFetch(jsonResponse(200, { ok: true }))
    await request('/api/test', { method: 'POST', headers: { 'Content-Type': 'application/json' } })
    const options = fetchMock.mock.calls[0][1]
    expect(options.method).toBe('POST')
    expect(options.headers.Authorization).toBe('Bearer abc123')
    expect(options.headers['Content-Type']).toBe('application/json')
  })

  it('returns the parsed body on success', async () => {
    mockFetch(jsonResponse(200, { name: 'Asha' }))
    await expect(request('/api/test')).resolves.toEqual({ name: 'Asha' })
  })

  it('returns null for a 204 response', async () => {
    mockFetch({ ok: true, status: 204 })
    await expect(request('/api/test')).resolves.toBeNull()
  })

  it('includes validation details in the error message', async () => {
    mockFetch(
      jsonResponse(400, {
        error: 'Validation failed',
        details: [{ field: 'phone', message: 'Phone must be 10 to 15 digits' }],
      }),
    )
    await expect(request('/api/test')).rejects.toThrow(
      'Validation failed: phone - Phone must be 10 to 15 digits',
    )
  })

  it('clears the token and calls the handler on a 401 when a token was sent', async () => {
    setToken('expired-token')
    const handler = vi.fn()
    setUnauthorizedHandler(handler)
    mockFetch(jsonResponse(401, { error: 'Invalid or expired token' }))
    await expect(request('/api/test')).rejects.toThrow('Invalid or expired token')
    expect(getToken()).toBeNull()
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('does not call the handler on a 401 when no token was sent (wrong password)', async () => {
    const handler = vi.fn()
    setUnauthorizedHandler(handler)
    mockFetch(jsonResponse(401, { error: 'Invalid username or password' }))
    await expect(request('/api/auth/login')).rejects.toThrow('Invalid username or password')
    expect(handler).not.toHaveBeenCalled()
  })

  it('rejects a response that is not JSON', async () => {
    mockFetch({ ok: true, status: 200, json: () => Promise.reject(new Error('bad json')) })
    await expect(request('/api/test')).rejects.toThrow('Invalid response from server')
  })
})