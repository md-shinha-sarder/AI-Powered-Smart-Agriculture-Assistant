import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'
import { useApp } from '../context/app-context.js'
import { friendlyAuthError, isSupabaseConfigured, supabase } from '../lib/supabase.js'

export default function RegisterPage() {
  const { session, authLoading, language, setLanguage, adoptSession, t } = useApp()
  const navigate = useNavigate()
  const [preferred, setPreferred] = useState(language)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  if (!authLoading && session) return <Navigate to="/dashboard" replace />

  async function submit(event) {
    event.preventDefault()
    if (!supabase) {
      setError('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.')
      return
    }
    const form = new FormData(event.currentTarget)
    const fullName = form.get('fullName')?.toString().trim()
    const email = form.get('email')?.toString().trim()
    const password = form.get('password')?.toString()
    setLoading(true)
    setError('')
    setNotice('')
    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName, language: preferred },
          emailRedirectTo: `${window.location.origin}/dashboard`,
        },
      })
      if (signUpError) throw signUpError
      setLanguage(preferred)
      if (data.session) {
        adoptSession(data.session)
        navigate('/dashboard', { replace: true })
      } else {
        setNotice('Account created. Check your email to confirm the address, then log in.')
      }
    } catch (authError) {
      setError(friendlyAuthError(authError.message))
    } finally {
      setLoading(false)
    }
  }

  return <div className="auth-page">
    <section className="auth-card">
      <h1>{t('registerTitle')}</h1>
      <p className="auth-sub">{t('registerSub')}</p>

      {!isSupabaseConfigured && <div className="notice-error">
        <b>Supabase is not configured.</b>
        <span>Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to the project .env file.</span>
      </div>}

      <form className="auth-form" onSubmit={submit}>
        <label>{t('fullName')}
          <input name="fullName" type="text" autoComplete="name" placeholder="Rahim Uddin" required />
        </label>
        <label>{t('email')}
          <input name="email" type="email" autoComplete="email" placeholder="rahim@example.com" required />
        </label>
        <label>{t('password')}
          <input name="password" type="password" autoComplete="new-password" placeholder={t('passwordHint')} minLength={8} required />
        </label>
        <label>{t('preferredLanguage')}</label>
        <div className="radio-row">
          <label><input type="radio" name="language" value="Bangla" checked={preferred === 'Bangla'} onChange={() => setPreferred('Bangla')} /> {t('bangla')}</label>
          <label><input type="radio" name="language" value="English" checked={preferred === 'English'} onChange={() => setPreferred('English')} /> {t('english')}</label>
        </div>
        <button className="btn btn-primary btn-block" type="submit" disabled={loading || !isSupabaseConfigured}>
          {loading ? <LoaderCircle size={15} className="spin" /> : t('createBtn')}
        </button>
      </form>

      <p className="auth-alt">{t('haveAccount')} <Link className="link" to="/login">{t('logIn')}</Link></p>
      {notice && <p className="auth-success" role="status">{notice}</p>}
      {error && <p className="auth-error" role="alert">{error}</p>}
    </section>
  </div>
}
