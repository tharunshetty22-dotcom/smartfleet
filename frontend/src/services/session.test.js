import { describe, it, expect, beforeEach } from 'vitest'
import { getCurrentUser } from './session.js'

const tokenWith = (payload) => 'h.' + btoa(JSON.stringify(payload)) + '.s'

beforeEach(() => localStorage.clear())

describe('getCurrentUser', () => {
  it('reads the id and role from the stored token', () => {
    localStorage.setItem('smartfleet_token', tokenWith({ sub: 'u1', role: 'admin' }))
    expect(getCurrentUser()).toEqual({ id: 'u1', role: 'admin' })
  })

  it('returns nulls when there is no token or it is garbage', () => {
    expect(getCurrentUser()).toEqual({ id: null, role: null })
    localStorage.setItem('smartfleet_token', 'garbage')
    expect(getCurrentUser()).toEqual({ id: null, role: null })
  })
})
