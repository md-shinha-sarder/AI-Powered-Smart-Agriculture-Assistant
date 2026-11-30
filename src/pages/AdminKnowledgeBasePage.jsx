import { useEffect, useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import { fetchKnowledge, knowledgeCategories, saveKnowledge } from '../lib/admin.js'
import { crops } from '../lib/ai.js'

const blank = (category) => ({
  id: null,
  category,
  crop: 'Rice',
  title: '',
  name_bn: '',
  description: '',
  published: true,
})

export default function AdminKnowledgeBasePage() {
  const [category, setCategory] = useState('Diseases')
  const [entries, setEntries] = useState([])
  const [form, setForm] = useState(blank('Diseases'))
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [version, setVersion] = useState(0)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    fetchKnowledge(category)
      .then((rows) => { if (active) { setEntries(rows); setLoading(false) } })
      .catch((loadError) => { if (active) { setError(loadError.message || 'Could not load the knowledge base.'); setLoading(false) } })
    return () => { active = false }
  }, [category, version])

  function switchCategory(next) {
    setCategory(next)
    setForm(blank(next))
    setLoading(true)
    setNotice('')
    setError('')
  }

  function edit(entry) {
    setForm({
      id: entry.id,
      category,
      crop: entry.crop || 'Rice',
      title: entry.title || '',
      name_bn: entry.name_bn || '',
      description: entry.description || '',
      published: entry.published ?? true,
    })
    setNotice('')
    setError('')
  }

  function addNew() {
    setForm(blank(category))
    setNotice('')
    setError('')
  }

  async function submit(event) {
    event.preventDefault()
    if (!form.title.trim()) {
      setError('Give this entry a name first.')
      return
    }
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await saveKnowledge({ ...form, title: form.title.trim() })
      setVersion((current) => current + 1)
      setNotice('Saved.')
      setForm((current) => ({ ...current, id: current.id ?? 'saved' }))
    } catch (saveError) {
      setError(saveError.message || 'Could not save this entry.')
    } finally {
      setSaving(false)
    }
  }

  const isDisease = category === 'Diseases'
  const noun = isDisease ? 'disease' : category === 'Crops' ? 'crop' : 'care tip'

  return <>
    <h1>Knowledge Base</h1>

    <div className="kb-tabs">
      {knowledgeCategories.map((name) => <button
        key={name}
        type="button"
        className={`kb-tab${category === name ? ' active' : ''}`}
        onClick={() => switchCategory(name)}
      >{name}</button>)}
      <button className="btn btn-primary btn-sm" type="button" onClick={addNew}>+ Add {noun}</button>
    </div>

    {(notice || error) && <div className={error ? 'notice-error' : 'auth-success'} role="status">
      {error ? <><b>Knowledge base error.</b><span>{error}</span></> : notice}
    </div>}

    <div className="kb-grid">
      <section className="kb-list">
        {loading
          ? <div className="loading-state"><LoaderCircle size={16} className="spin" /> Loading…</div>
          : entries.length === 0
            ? <div className="empty-state">No {noun} entries yet. Use “Add {noun}” to create one.</div>
            : entries.map((entry) => <button
                key={entry.id}
                type="button"
                className={`kb-row${form.id === entry.id ? ' active' : ''}`}
                onClick={() => edit(entry)}
              >
                <strong>{entry.title}</strong>
                <span className="crop-cell">{entry.crop || '—'}</span>
                <span className={`status-pill ${entry.published ? 'on' : 'off'}`}>{entry.published ? 'Active' : 'Off'}</span>
              </button>)}
      </section>

      <aside className="kb-form">
        <h2>{form.id ? 'Edit' : 'Add'} {noun}</h2>
        <form onSubmit={submit}>
          <label className="field">
            <span>Crop</span>
            <select className="select" value={form.crop} onChange={(event) => setForm({ ...form, crop: event.target.value })}>
              {crops.map((name) => <option key={name} value={name}>{name}</option>)}
            </select>
          </label>

          <label className="field">
            <span>{isDisease ? 'Name (English)' : 'Title'}</span>
            <input className="input" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} placeholder={isDisease ? 'Rice Blast' : 'Entry title'} required />
          </label>

          {isDisease && <label className="field">
            <span>Name (Bangla)</span>
            <input className="input" value={form.name_bn} onChange={(event) => setForm({ ...form, name_bn: event.target.value })} placeholder="বাংলা নাম" />
          </label>}

          <label className="field">
            <span>{isDisease ? 'Symptoms (English)' : 'Description'}</span>
            <textarea className="textarea" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder={isDisease ? 'Spindle-shaped spots with grey centres…' : 'Short description'} />
          </label>

          <label className="switch">
            <input type="checkbox" checked={form.published} onChange={(event) => setForm({ ...form, published: event.target.checked })} />
            <span className="switch-track" />
            {form.published ? 'Active' : 'Off'}
          </label>

          <div className="kb-form-actions">
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? <LoaderCircle size={14} className="spin" /> : 'Save'}
            </button>
            <button className="btn btn-outline" type="button" onClick={addNew} disabled={saving}>Cancel</button>
          </div>
        </form>
      </aside>
    </div>
  </>
}
