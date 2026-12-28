import { useEffect, useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import { apiRequest } from '../lib/api.js'

const defaults = {
  site_name: 'Smart Agri Assistant',
  tagline: 'AI-powered crop care guidance',
  primary_color: '#2447e5',
  maintenance_mode: false,
}

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState(defaults)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    apiRequest('/api/admin/settings')
      .then((data) => setSettings({ ...defaults, ...data.settings, maintenance_mode: data.settings?.maintenance_mode === 'true' }))
      .catch((loadError) => setError(loadError.message))
      .finally(() => setLoading(false))
  }, [])

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    setError('')
    try {
      const data = await apiRequest('/api/admin/settings', { method: 'PUT', body: settings })
      setSettings({ ...defaults, ...data.settings, maintenance_mode: data.settings?.maintenance_mode === 'true' })
      setMessage('Site settings saved.')
    } catch (saveError) {
      setError(saveError.message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="loading-state"><LoaderCircle size={16} className="spin" /> Loading settings...</div>

  return <section className="admin-content">
    <div className="admin-page-heading">
      <div><span className="eyebrow">Administration</span><h1>Site Settings</h1></div>
    </div>
    <form className="admin-settings-card" onSubmit={submit}>
      <label>Site name
        <input value={settings.site_name} maxLength={80} required onChange={(event) => setSettings({ ...settings, site_name: event.target.value })} />
      </label>
      <label>Tagline
        <input value={settings.tagline} maxLength={160} required onChange={(event) => setSettings({ ...settings, tagline: event.target.value })} />
      </label>
      <label>Primary color
        <input type="color" value={settings.primary_color} onChange={(event) => setSettings({ ...settings, primary_color: event.target.value })} />
      </label>
      <label className="settings-check">
        <input type="checkbox" checked={settings.maintenance_mode} onChange={(event) => setSettings({ ...settings, maintenance_mode: event.target.checked })} />
        Maintenance mode
      </label>
      <button className="btn btn-primary" type="submit" disabled={saving}>
        {saving ? <LoaderCircle size={15} className="spin" /> : 'Save settings'}
      </button>
      {message && <p className="admin-success" role="status">{message}</p>}
      {error && <p className="auth-error" role="alert">{error}</p>}
    </form>
  </section>
}
