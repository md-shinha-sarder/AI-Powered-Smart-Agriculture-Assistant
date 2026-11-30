import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowLeft, LoaderCircle, ShieldCheck } from 'lucide-react'
import { useApp } from '../context/app-context.js'
import { friendlyAuthError, isMissingTableError, isSupabaseConfigured, supabase } from '../lib/supabase.js'

export default function AdminLoginPage() {
  const { authLoading, session, profileLoaded, isAdmin, adoptSession, signOut, t } = useApp()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (authLoading || (session && !profileLoaded)) return <div className="loading-state"><LoaderCircle size={16} className="spin" /> {t('loading')}</div>
  if (session && isAdmin) return <Navigate to="/admin" replace />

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
    try {
      if (session) await signOut()
      const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password })
      if (signInError) throw signInError

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.user.id)
        .maybeSingle()

      if (profileError) {
        if (isMissingTableError(profileError)) {
          await supabase.auth.signOut()
          throw new Error('The Supabase tables are missing. Run supabase/schema.sql in the SQL editor first.')
        }
        throw profileError
      }
      if (profile?.role !== 'admin') {
        await supabase.auth.signOut()
        throw new Error('This account is not an administrator.')
      }
      adoptSession(data.session)
      navigate('/admin', { replace: true })
    } catch (loginError) {
      setError(friendlyAuthError(loginError.message))
    } finally {
      setLoading(false)
    }
  }

  return <div className="auth-page">
    <section className="auth-card">
      <span className="eyebrow">ADMINISTRATOR</span>
      <h1>Admin login</h1>
      <p className="auth-sub">Sign in with an administrator account stored in Supabase.</p>

      {!isSupabaseConfigured && <div className="notice-error">
        <b>Supabase is not configured.</b>
        <span>Add the Supabase URL and publishable key to the project .env file.</span>
      </div>}

      <form className="auth-form" onSubmit={submit}>
        <label>Email
          <input name="email" type="email" required autoComplete="username" placeholder="admin@example.com" />
        </label>
        <label>Password
          <input name="password" type="password" required autoComplete="current-password" placeholder="Your admin password" />
        </label>
        <button className="btn btn-primary btn-block" type="submit" disabled={loading || !isSupabaseConfigured}>
          {loading ? <LoaderCircle size={15} className="spin" /> : t('logIn')}
        </button>
      </form>

      {error && <p className="auth-error" role="alert">{error}</p>}

      <p className="auth-preview-note"><ShieldCheck size={13} /> Access is checked against the role column in the profiles table.</p>
      <Link className="link small center" to="/login"><ArrowLeft size={12} /> Back to farmer sign in</Link>
    </section>
  </div>
}
