import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowLeft, LoaderCircle, ShieldCheck } from 'lucide-react'
import { useApp } from '../context/app-context.js'
import { apiRequest } from '../lib/api.js'

export default function AdminLoginPage() {
  const { authLoading, session, profileLoaded, isAdmin, adoptSession, signOut, t } = useApp()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (authLoading || (session && !profileLoaded)) return <div className="loading-state"><LoaderCircle size={16} className="spin" /> {t('loading')}</div>
  if (session && isAdmin) return <Navigate to="/admin" replace />

  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = form.get('email')?.toString().trim()
    const password = form.get('password')?.toString()

    setLoading(true)
    setError('')
    try {
      if (session) await signOut()
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        token: '',
        body: { email, password },
      })
      if (data.user?.role !== 'admin') {
        await apiRequest('/api/auth/logout', { method: 'POST', token: data.token }).catch(() => {})
        throw new Error('This account is not an administrator.')
      }
      adoptSession({ token: data.token, user: data.user })
      navigate('/admin', { replace: true })
    } catch (loginError) {
      setError(loginError.message || 'Invalid administrator credentials.')
    } finally {
      setLoading(false)
    }
  }

  return <div className="auth-page">
    <section className="auth-card">
      <span className="eyebrow">ADMINISTRATOR</span>
      <h1>Admin login</h1>
      <p className="auth-sub">Sign in with an administrator account.</p>

      <form className="auth-form" onSubmit={submit}>
        <label>Email
          <input name="email" type="email" required autoComplete="username" placeholder="admin@example.com" />
        </label>
        <label>Password
          <input name="password" type="password" required autoComplete="current-password" placeholder="Your admin password" />
        </label>
        <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
          {loading ? <LoaderCircle size={15} className="spin" /> : t('logIn')}
        </button>
      </form>

      {error && <p className="auth-error" role="alert">{error}</p>}

      <p className="auth-preview-note"><ShieldCheck size={13} /> Access is verified via JWT role claims and database status.</p>
      <Link className="link small center" to="/login"><ArrowLeft size={12} /> Back to farmer sign in</Link>
    </section>
  </div>
}
