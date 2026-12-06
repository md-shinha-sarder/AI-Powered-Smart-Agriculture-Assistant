import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'
import { useApp } from '../context/app-context.js'
import { initials } from '../lib/ai.js'

export default function ProfilePage() {
  const { authLoading, session, profile, userName, language, setLanguage, diagnoses, signOut, saveProfile, isAdmin, t } = useApp()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState(userName || '')
  const [preferred, setPreferred] = useState(language)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  if (authLoading) return <div className="loading-state"><LoaderCircle size={16} className="spin" /> {t('loading')}</div>
  if (!session) return <Navigate to="/login" replace state={{ from: '/profile' }} />

  const memberSince = session.user.created_at
    ? new Date(session.user.created_at).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
    : '—'

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setNotice('')
    setError('')
    try {
      await saveProfile({
        name: fullName.trim(),
        preferred_language: preferred === 'Bangla' ? 'bn' : 'en',
      })
      setLanguage(preferred)
      setNotice('Profile saved.')
    } catch (saveError) {
      setError(saveError.message || 'Could not save your profile.')
    } finally {
      setSaving(false)
    }
  }

  async function logOut() {
    await signOut()
    navigate('/')
  }

  return <div className="page">
    <div className="page-head">
      <div>
        <h1>{t('profileTitle')}</h1>
      </div>
    </div>

    <div className="profile-grid">
      <section className="profile-card">
        <div className="profile-id">
          <span className="avatar-lg">{initials(fullName, session.user.email)}</span>
          <div>
            <strong>{fullName || session.user.email}</strong>
            <small>{isAdmin ? t('adminAccount') : t('farmerAccount')}</small>
          </div>
        </div>

        <form className="profile-form" onSubmit={submit}>
          <label className="field">
            <span>{t('fullName')}</span>
            <input className="input" value={fullName} onChange={(event) => setFullName(event.target.value)} minLength={2} maxLength={100} required />
          </label>
          <label className="field">
            <span>{t('email')}</span>
            <input className="input" value={profile?.email || session.user.email || ''} disabled />
            <span className="hint">{t('emailCannotChange')}</span>
          </label>
          <label className="field">
            <span>{t('preferredLanguage')}</span>
            <select className="select" value={preferred} onChange={(event) => setPreferred(event.target.value)}>
              <option value="Bangla">{t('bangla')}</option>
              <option value="English">{t('english')}</option>
            </select>
          </label>
          <button className="btn btn-primary" type="submit" disabled={saving}>
            {saving ? <LoaderCircle size={15} className="spin" /> : t('save')}
          </button>
          {notice && <p className="auth-success" role="status">{notice}</p>}
          {error && <p className="auth-error" role="alert">{error}</p>}
        </form>
      </section>

      <aside className="account-card">
        <h2>{t('yourAccount')}</h2>
        <div className="stat-line"><span>{t('savedDiagnosesCount')}</span><b>{diagnoses.length}</b></div>
        <div className="stat-line"><span>{t('memberSince')}</span><b>{memberSince}</b></div>
        {isAdmin && <div className="stat-line">
          <span>{t('adminPanel')}</span>
          <Link className="link small" to="/admin">{t('admin')} →</Link>
        </div>}
        <button className="btn btn-outline btn-block" type="button" onClick={logOut}>{t('logOut')}</button>
      </aside>
    </div>
  </div>
}
