import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { LoaderCircle, ShieldCheck } from 'lucide-react'
import { useApp } from '../context/app-context.js'
import { apiRequest } from '../lib/api.js'

export default function LoginPage() {
  const { session, authLoading, t, adoptSession, continueAsGuest } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const rawFrom = location.state?.from
  const from = typeof rawFrom === 'string' && rawFrom.startsWith('/') && !rawFrom.startsWith('//') ? rawFrom : '/'

  if (!authLoading && session) return <Navigate to={from} replace />

  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = form.get('email')?.toString().trim()
    const password = form.get('password')?.toString()
    setLoading(true)
    setError('')
    try {
      const data = await apiRequest('/api/auth/login', {
        method: 'POST',
        token: '',
        body: { email, password },
      })
      adoptSession({ token: data.token, user: data.user })
      navigate(from, { replace: true })
    } catch (authError) {
      setError(authError.message || 'Invalid email or password.')
    } finally {
      setLoading(false)
    }
  }

  function enterAsGuest() {
    continueAsGuest()
    navigate('/')
  }

  return <div className="auth-page">
    <section className="auth-card">
      <h1>{t('loginTitle')}</h1>
      <p className="auth-sub">{t('loginSub')}</p>

      <form className="auth-form" onSubmit={submit}>
        <label>{t('email')}<input name="email" type="email" autoComplete="email" placeholder="rahim@example.com" required /></label>
        <label>{t('password')}<input name="password" type="password" autoComplete="current-password" placeholder="••••••••" required /></label>
        <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
          {loading ? <LoaderCircle size={15} className="spin" /> : t('logIn')}
        </button>
      </form>

      <p className="auth-alt">{t('newHere')} <Link className="link" to="/register">{t('createAccount')}</Link></p>

      <div className="auth-divider"><span>{t('or')}</span></div>
      <button className="btn btn-outline btn-block" type="button" onClick={enterAsGuest}>{t('continueGuest')}</button>

      {error && <p className="auth-error" role="alert">{error}</p>}

      <p className="auth-preview-note"><ShieldCheck size={13} /> Secured with bcrypt password hashing and JWT sessions.</p>
      <Link className="link small center" to="/admin/login">{t('adminSignIn')}</Link>
    </section>
  </div>
}
