import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'
import { useApp } from '../context/app-context.js'
import { apiRequest } from '../lib/api.js'

export default function RegisterPage() {
  const { session, authLoading, language, setLanguage, adoptSession, t } = useApp()
  const navigate = useNavigate()
  const [preferred, setPreferred] = useState(language)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  if (!authLoading && session) return <Navigate to="/" replace />

  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const fullName = form.get('fullName')?.toString().trim()
    const email = form.get('email')?.toString().trim()
    const password = form.get('password')?.toString()
    setLoading(true)
    setError('')
    try {
      const data = await apiRequest('/api/auth/register', {
        method: 'POST',
        token: '',
        body: {
          name: fullName,
          email,
          password,
          preferred_language: preferred === 'Bangla' ? 'bn' : 'en',
        },
      })
      setLanguage(preferred)
      adoptSession({ token: data.token, user: data.user })
      navigate('/', { replace: true })
    } catch (authError) {
      setError(authError.message || 'Could not create account.')
    } finally {
      setLoading(false)
    }
  }

  return <div className="auth-page">
    <section className="auth-card">
      <h1>{t('registerTitle')}</h1>
      <p className="auth-sub">{t('registerSub')}</p>

      <form className="auth-form" onSubmit={submit}>
        <label>{t('fullName')}
          <input name="fullName" type="text" autoComplete="name" placeholder="Rahim Uddin" minLength={2} maxLength={100} required />
        </label>
        <label>{t('email')}
          <input name="email" type="email" autoComplete="email" placeholder="rahim@example.com" required />
        </label>
        <label>{t('password')}
          <input name="password" type="password" autoComplete="new-password" placeholder={t('passwordHint')} minLength={8} maxLength={72} required />
        </label>
        <label>{t('preferredLanguage')}</label>
        <div className="radio-row">
          <label><input type="radio" name="language" value="Bangla" checked={preferred === 'Bangla'} onChange={() => setPreferred('Bangla')} /> {t('bangla')}</label>
          <label><input type="radio" name="language" value="English" checked={preferred === 'English'} onChange={() => setPreferred('English')} /> {t('english')}</label>
        </div>
        <button className="btn btn-primary btn-block" type="submit" disabled={loading}>
          {loading ? <LoaderCircle size={15} className="spin" /> : t('createBtn')}
        </button>
      </form>

      <p className="auth-alt">{t('haveAccount')} <Link className="link" to="/login">{t('logIn')}</Link></p>
      {error && <p className="auth-error" role="alert">{error}</p>}
    </section>
  </div>
}
