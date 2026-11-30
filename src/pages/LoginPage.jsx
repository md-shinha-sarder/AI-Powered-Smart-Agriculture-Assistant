import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { LoaderCircle, ShieldCheck } from 'lucide-react'
import GoogleMark from '../common/GoogleMark.jsx'
import { useApp } from '../context/app-context.js'
import { friendlyAuthError, isSupabaseConfigured, supabase } from '../lib/supabase.js'
import { useGoogleReady } from '../lib/useGoogle.js'

export default function LoginPage() {
  const { session, authLoading, t, adoptSession, continueAsGuest } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const googleReady = useGoogleReady()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const from = location.state?.from || '/dashboard'

  if (!authLoading && session) return <Navigate to={from} replace />

  async function signInWithGoogle() {
    if (!supabase) {
      setError('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.')
      return
    }
    setError('')
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/dashboard` },
    })
    if (oauthError) setError(friendlyAuthError(oauthError.message))
  }

  async function submit(event) {
    event.preventDefault()
    if (!supabase) {
      setError('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.')
      return
    }
    const form = new FormData(event.currentTarget)
    const email = form.get('email')?.toString().trim()
    const password = form.get('password')?.toString()
    setLoading(true)
    setError('')
    setNotice('')
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password })
      if (signInError) throw signInError
      adoptSession(data.session)
      navigate(from, { replace: true })
    } catch (authError) {
      setError(friendlyAuthError(authError.message))
    } finally {
      setLoading(false)
    }
  }

  function enterAsGuest() {
    continueAsGuest()
    navigate('/dashboard')
  }

  return <div className="auth-page">
    <section className="auth-card">
      <h1>{t('loginTitle')}</h1>
      <p className="auth-sub">{t('loginSub')}</p>

      {!isSupabaseConfigured && <div className="notice-error">
        <b>Supabase is not configured.</b>
        <span>Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to the project .env file.</span>
      </div>}

      <button className="btn btn-outline btn-block google-btn" type="button" onClick={signInWithGoogle} disabled={!isSupabaseConfigured || googleReady === false}>
        <GoogleMark /> {t('continueGoogle')}
      </button>
      {googleReady === false && <p className="hint">Google sign-in is not enabled in Supabase yet. Use email and password, or guest mode, for now.</p>}

      <div className="auth-divider"><span>{t('or')}</span></div>

      <form className="auth-form" onSubmit={submit}>
        <label>{t('email')}<input name="email" type="email" autoComplete="email" placeholder="rahim@example.com" required /></label>
        <label>{t('password')}<input name="password" type="password" autoComplete="current-password" placeholder="••••••••" required /></label>
        <button className="btn btn-primary btn-block" type="submit" disabled={loading || !isSupabaseConfigured}>
          {loading ? <LoaderCircle size={15} className="spin" /> : t('logIn')}
        </button>
      </form>

      <p className="auth-alt">{t('newHere')} <Link className="link" to="/register">{t('createAccount')}</Link></p>

      <div className="auth-divider"><span>{t('or')}</span></div>
      <button className="btn btn-outline btn-block" type="button" onClick={enterAsGuest}>{t('continueGuest')}</button>

      {notice && <p className="auth-success" role="status">{notice}</p>}
      {error && <p className="auth-error" role="alert">{error}</p>}

      <p className="auth-preview-note"><ShieldCheck size={13} /> Accounts are managed securely by Supabase.</p>
      <Link className="link small center" to="/admin/login">{t('adminSignIn')}</Link>
    </section>
  </div>
}
