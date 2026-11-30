import { useState } from 'react'

export default function AdminLoginPage({ navigate, setAuthUser }) {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(event) {
    event.preventDefault()
    setLoading(true)
    setError('')
    const form = new FormData(event.currentTarget)
    try {
      const response = await fetch('/api/auth/admin', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.get('email'), password: form.get('password') }),
      })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || 'Admin login failed.')
      setAuthUser(payload.user, payload.role)
      navigate('admin-dashboard')
    } catch (loginError) {
      setError(loginError.message)
    } finally {
      setLoading(false)
    }
  }

  return <main className="auth-page"><form className="auth-card" onSubmit={submit}>
    <h2>Admin login</h2><p>Sign in with an administrator account stored in the database.</p>
    <label>Email<input name="email" type="email" required autoComplete="username" /></label>
    <label>Password<input name="password" type="password" required autoComplete="current-password" /></label>
    {error && <p className="auth-error">{error}</p>}
    <button className="btn-green auth-submit" type="submit" disabled={loading}>{loading ? 'Signing in...' : 'Log in'}</button>
  </form></main>
}
