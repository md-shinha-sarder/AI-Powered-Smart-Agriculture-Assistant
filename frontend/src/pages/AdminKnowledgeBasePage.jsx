import { useEffect, useState } from 'react'
import { LoaderCircle, Trash2 } from 'lucide-react'
import { deleteKnowledge, fetchKnowledge, knowledgeCategories, saveKnowledge } from '../lib/admin.js'

const TIP_TYPES = ['fertilizer', 'watering', 'cultivation', 'prevention', 'care']

const blankForm = (category, crops = []) => ({
  id: null,
  category,
  crop_id: crops[0]?.crop_id || 1,
  disease_id: '',
  name_en: '',
  name_bn: '',
  symptoms_en: '',
  symptoms_bn: '',
  tip_type: 'prevention',
  content_en: '',
  content_bn: '',
  is_active: true,
})

export default function AdminKnowledgeBasePage() {
  const [category, setCategory] = useState('Diseases')
  const [crops, setCrops] = useState([])
  const [diseases, setDiseases] = useState([])
  const [entries, setEntries] = useState([])
  const [form, setForm] = useState(blankForm('Diseases'))
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [version, setVersion] = useState(0)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([
      fetchKnowledge('Crops'),
      fetchKnowledge('Diseases'),
      fetchKnowledge(category),
    ])
      .then(([cropRows, diseaseRows, rows]) => {
        if (!active) return
        setCrops(cropRows)
        setDiseases(diseaseRows)
        setEntries(rows)
        setForm((current) => ({ ...current, crop_id: current.crop_id || cropRows[0]?.crop_id || 1 }))
        setLoading(false)
      })
      .catch((loadError) => {
        if (!active) return
        setError(loadError.message || 'Could not load the knowledge base.')
        setLoading(false)
      })
    return () => { active = false }
  }, [category, version])

  function switchCategory(next) {
    setCategory(next)
    setForm(blankForm(next, crops))
    setLoading(true)
    setNotice('')
    setError('')
  }

  function entryId(entry) {
    return entry.crop_id && category === 'Crops'
      ? entry.crop_id
      : entry.disease_id && category === 'Diseases'
        ? entry.disease_id
        : entry.tip_id
  }

  function edit(entry) {
    setForm({
      id: entryId(entry),
      category,
      crop_id: entry.crop_id || crops[0]?.crop_id || 1,
      disease_id: entry.disease_id ? String(entry.disease_id) : '',
      name_en: entry.name_en || '',
      name_bn: entry.name_bn || '',
      symptoms_en: entry.symptoms_en || '',
      symptoms_bn: entry.symptoms_bn || '',
      tip_type: entry.tip_type || 'prevention',
      content_en: entry.content_en || '',
      content_bn: entry.content_bn || '',
      is_active: entry.is_active ?? true,
    })
    setNotice('')
    setError('')
  }

  function addNew() {
    setForm(blankForm(category, crops))
    setNotice('')
    setError('')
  }

  async function submit(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await saveKnowledge(category, form)
      setVersion((current) => current + 1)
      setNotice('Saved.')
      setForm(blankForm(category, crops))
    } catch (saveError) {
      setError(saveError.message || 'Could not save this entry.')
    } finally {
      setSaving(false)
    }
  }

  async function removeEntry() {
    if (!form.id) return
    setSaving(true)
    setError('')
    setNotice('')
    try {
      await deleteKnowledge(category, form.id)
      setVersion((current) => current + 1)
      setNotice('Deleted.')
      setForm(blankForm(category, crops))
    } catch (deleteError) {
      setError(deleteError.message || 'Could not delete this entry.')
    } finally {
      setSaving(false)
    }
  }

  const isCrops = category === 'Crops'
  const isDisease = category === 'Diseases'
  const isTips = category === 'Care Tips'
  const noun = isDisease ? 'disease' : isCrops ? 'crop' : 'care tip'
  const filteredDiseases = diseases.filter((d) => Number(d.crop_id) === Number(form.crop_id))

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
            : entries.map((entry) => {
                const id = entryId(entry)
                const title = isTips ? `[${entry.tip_type}] ${entry.content_en.slice(0, 48)}` : entry.name_en
                const sub = isCrops ? entry.name_bn : (entry.crop_name_en || '—')
                const active = isTips ? true : Boolean(entry.is_active)
                return <button
                  key={`${category}-${id}`}
                  type="button"
                  className={`kb-row${form.id === id ? ' active' : ''}`}
                  onClick={() => edit(entry)}
                >
                  <strong>{title}</strong>
                  <span className="crop-cell">{sub}</span>
                  <span className={`status-pill ${active ? 'on' : 'off'}`}>{active ? 'Active' : 'Off'}</span>
                </button>
              })}
      </section>

      <aside className="kb-form">
        <h2>{form.id ? 'Edit' : 'Add'} {noun}</h2>
        <form onSubmit={submit}>
          {!isCrops && <label className="field">
            <span>Crop</span>
            <select className="select" value={form.crop_id} onChange={(event) => setForm({ ...form, crop_id: Number(event.target.value), disease_id: '' })}>
              {crops.map((c) => <option key={c.crop_id} value={c.crop_id}>{c.name_en}</option>)}
            </select>
          </label>}

          {isTips && <>
            <label className="field">
              <span>Disease (leave blank for general crop tip)</span>
              <select className="select" value={form.disease_id} onChange={(event) => setForm({ ...form, disease_id: event.target.value })}>
                <option value="">General crop tip</option>
                {filteredDiseases.map((d) => <option key={d.disease_id} value={d.disease_id}>{d.name_en}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Tip type</span>
              <select className="select" value={form.tip_type} onChange={(event) => setForm({ ...form, tip_type: event.target.value })}>
                {TIP_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
            </label>
            <label className="field">
              <span>Content (English)</span>
              <textarea className="textarea" value={form.content_en} onChange={(event) => setForm({ ...form, content_en: event.target.value })} required />
            </label>
            <label className="field">
              <span>Content (Bangla)</span>
              <textarea className="textarea" value={form.content_bn} onChange={(event) => setForm({ ...form, content_bn: event.target.value })} required />
            </label>
          </>}

          {!isTips && <>
            <label className="field">
              <span>Name (English)</span>
              <input className="input" value={form.name_en} onChange={(event) => setForm({ ...form, name_en: event.target.value })} required />
            </label>
            <label className="field">
              <span>Name (Bangla)</span>
              <input className="input" value={form.name_bn} onChange={(event) => setForm({ ...form, name_bn: event.target.value })} required />
            </label>
          </>}

          {isDisease && <>
            <label className="field">
              <span>Symptoms (English)</span>
              <textarea className="textarea" value={form.symptoms_en} onChange={(event) => setForm({ ...form, symptoms_en: event.target.value })} />
            </label>
            <label className="field">
              <span>Symptoms (Bangla)</span>
              <textarea className="textarea" value={form.symptoms_bn} onChange={(event) => setForm({ ...form, symptoms_bn: event.target.value })} />
            </label>
          </>}

          {!isTips && <label className="switch">
            <input type="checkbox" checked={form.is_active} onChange={(event) => setForm({ ...form, is_active: event.target.checked })} />
            <span className="switch-track" />
            {form.is_active ? 'Active' : 'Off'}
          </label>}

          <div className="kb-form-actions">
            <button className="btn btn-primary" type="submit" disabled={saving}>
              {saving ? <LoaderCircle size={14} className="spin" /> : 'Save'}
            </button>
            {form.id && <button className="btn btn-danger" type="button" onClick={removeEntry} disabled={saving}>
              <Trash2 size={14} /> Delete
            </button>}
            <button className="btn btn-outline" type="button" onClick={addNew} disabled={saving}>Cancel</button>
          </div>
        </form>
      </aside>
    </div>
  </>
}
