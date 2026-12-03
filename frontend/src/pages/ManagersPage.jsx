import { useState } from 'react'
import { createManager } from '../services/authApi.js'

export default function ManagersPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setSubmitting(true)
    try {
      const { user } = await createManager(username, password)
      setMessage('Manager ' + user.username + ' created. They can now sign in.')
      setUsername('')
      setPassword('')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section aria-label={'Managers'}>
      <h2>Managers</h2>
      <p>Create a sign-in for another manager. Passwords need at least 12 characters.</p>
      <form onSubmit={handleSubmit}>
        <label htmlFor={'new-username'}>New manager username</label>
        <input
          id={'new-username'}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete={'off'}
        />
        <label htmlFor={'new-password'}>New manager password</label>
        <input
          id={'new-password'}
          type={'password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={'new-password'}
        />
        <button type={'submit'} disabled={submitting}>
          {submitting ? 'Adding...' : 'Add manager'}
        </button>
      </form>
      {error && <p role={'alert'}>{error}</p>}
      {message && <p role={'status'}>{message}</p>}
    </section>
  )
}
