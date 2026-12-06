import { useCallback, useEffect, useState } from 'react'
import { createManager, deleteManager, listManagers } from '../services/authApi.js'
import { getCurrentUser } from '../services/session.js'

export default function ManagersPage() {
  const me = getCurrentUser()
  const [users, setUsers] = useState([])
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('manager')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const reload = useCallback(async () => {
    try {
      const { users: list } = await listManagers()
      setUsers(list)
    } catch (err) {
      setError(err.message)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    listManagers()
      .then(({ users: list }) => { if (!cancelled) setUsers(list) })
      .catch((err) => { if (!cancelled) setError(err.message) })
    return () => { cancelled = true }
  }, [])

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setSubmitting(true)
    try {
      const { user } = await createManager(username, password, role)
      setMessage('Account ' + user.username + ' created as ' + user.role + '.')
      setUsername('')
      setPassword('')
      await reload()
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  async function handleDelete(user) {
    if (!window.confirm('Delete the account ' + user.username + '?')) return
    setError('')
    setMessage('')
    try {
      await deleteManager(user._id)
      setMessage('Account ' + user.username + ' deleted.')
      await reload()
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <section aria-label={'Managers'}>
      <h2>Accounts</h2>
      <p>Admins can create and remove sign-ins. Passwords need at least 12 characters.</p>
      <form onSubmit={handleSubmit}>
        <label htmlFor={'new-username'}>New account username</label>
        <input id={'new-username'} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete={'off'} />
        <label htmlFor={'new-password'}>New account password</label>
        <input id={'new-password'} type={'password'} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={'new-password'} />
        <label htmlFor={'new-role'}>Role</label>
        <select id={'new-role'} value={role} onChange={(e) => setRole(e.target.value)}>
          <option value={'manager'}>Manager</option>
          <option value={'admin'}>Admin</option>
        </select>
        <button type={'submit'} disabled={submitting}>{submitting ? 'Adding...' : 'Add account'}</button>
      </form>
      {error && <p role={'alert'}>{error}</p>}
      {message && <p role={'status'}>{message}</p>}
      <table>
        <thead>
          <tr><th>Username</th><th>Role</th><th>Actions</th></tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user._id}>
              <td>{user.username}</td>
              <td>{user.role}</td>
              <td>
                {user._id === me.id ? 'You' : <button type={'button'} onClick={() => handleDelete(user)}>Delete {user.username}</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
