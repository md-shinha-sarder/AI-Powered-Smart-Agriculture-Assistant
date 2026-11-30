import { useState } from 'react'
import { ArrowLeft, LoaderCircle, ShieldCheck } from 'lucide-react'
import { friendlyAuthError, isMissingTableError, isSupabaseConfigured, supabase } from '../lib/supabase.js'

export default function AdminLoginPage({ navigate, onUserLogin, setAuthUser }) {
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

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
      if (setAuthUser) setAuthUser(data.user, 'admin')
      else navigate('admin')
    } catch (loginError) {
      setError(friendlyAuthError(loginError.message))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-card">
        <span className="eyebrow">ADMINISTRATOR</span>
        <h1>Admin login</h1>
        <p>Sign in with the email and password of an administrator account stored in Supabase.</p>

        {!isSupabaseConfigured && (
          <div className="notice-error">
            <b>Supabase is not configured.</b>
            <span>Add the Supabase URL and publishable key to the project .env file.</span>
          </div>
        )}

        <form className="auth-form admin-login-form" onSubmit={submit}>
          <label>Email<input name="email" type="email" required autoComplete="username" placeholder="admin@example.com" /></label>
          <label>Password<input name="password" type="password" required autoComplete="current-password" placeholder="Your admin password" /></label>
          <button className="primary-action auth-submit" type="submit" disabled={loading || !isSupabaseConfigured}>
            {loading ? <LoaderCircle size={15} className="spin" /> : 'Log in'}
          </button>
        </form>

        {error && <p className="auth-error" role="alert">{error}</p>}

        <p className="auth-preview-note">
          <ShieldCheck size={14} />
          Administrator access is checked against the role column in the Supabase profiles table.
        </p>
        <button className="guest-action" type="button" onClick={onUserLogin}><ArrowLeft size={14} /> Back to farmer sign in</button>
      </section>
    </div>
  )
}
