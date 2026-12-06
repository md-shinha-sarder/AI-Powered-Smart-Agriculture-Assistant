import { useEffect, useMemo, useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import { fetchAdminOverview, setUserActive } from '../lib/admin.js'
import { formatDate } from '../lib/ai.js'

export default function AdminUsersPage() {
  const [users, setUsers] = useState([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  useEffect(() => {
    let active = true
    fetchAdminOverview()
      .then((data) => {
        if (!active) return
        setUsers(data.users)
        setLoading(false)
      })
      .catch((loadError) => {
        if (!active) return
        setError(loadError.message || 'Could not load users.')
        setLoading(false)
      })
    return () => { active = false }
  }, [])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return users
    return users.filter((user) => `${user.name ?? ''} ${user.email ?? ''}`.toLowerCase().includes(needle))
  }, [users, query])

  async function toggle(user) {
    const next = !user.is_active
    setBusyId(user.user_id)
    setError('')
    try {
      await setUserActive(user.user_id, next)
      setUsers((current) => current.map((entry) => (entry.user_id === user.user_id ? { ...entry, is_active: next } : entry)))
    } catch (toggleError) {
      setError(toggleError.message || 'Could not update this account.')
    } finally {
      setBusyId('')
    }
  }

  return <>
    <h1>Manage Users</h1>

    <div className="admin-toolbar">
      <input
        className="input"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search by name or email"
        aria-label="Search by name or email"
      />
    </div>

    {error && <div className="notice-error"><b>User management error.</b><span>{error}</span></div>}

    <section className="admin-table-card">
      {loading
        ? <div className="loading-state"><LoaderCircle size={16} className="spin" /> Loading…</div>
        : <div className="table-wrap">
            <table className="data">
              <thead>
                <tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {filtered.map((user) => {
                  const active = Boolean(user.is_active)
                  return <tr key={user.user_id}>
                    <td><strong>{user.name || '—'}</strong></td>
                    <td>{user.email || '—'}</td>
                    <td><span className="role-badge">{user.role === 'admin' ? 'Admin' : 'User'}</span></td>
                    <td><span className={`status-pill ${active ? 'active' : 'off'}`}>{active ? 'Active' : 'Deactivated'}</span></td>
                    <td>
                      {user.role === 'admin'
                        ? <span className="hint">—</span>
                        : <button
                            className={`btn btn-sm ${active ? 'btn-danger' : 'btn-outline'}`}
                            type="button"
                            onClick={() => toggle(user)}
                            disabled={busyId === user.user_id}
                          >
                            {busyId === user.user_id ? <LoaderCircle size={13} className="spin" /> : active ? 'Deactivate' : 'Activate'}
                          </button>}
                    </td>
                  </tr>
                })}
              </tbody>
            </table>
            {filtered.length === 0 && <div className="empty-state">No users match this search.</div>}
          </div>}
    </section>

    {users.length > 0 && <p className="hint" style={{ marginTop: 12 }}>Latest account: {formatDate(users[0].created_at)}</p>}
  </>
}
