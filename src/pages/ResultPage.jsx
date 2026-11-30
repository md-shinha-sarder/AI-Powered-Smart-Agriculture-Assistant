import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Check, LoaderCircle } from 'lucide-react'
import { useApp } from '../context/app-context.js'
import { formatUploaded } from '../lib/ai.js'
import LeafPhoto from '../common/LeafPhoto.jsx'
import DiagnosisSummary, { LOW_CONFIDENCE } from '../common/DiagnosisSummary.jsx'

export default function ResultPage() {
  const { session, lastResult, setLastResult, addDiagnosis, t } = useApp()
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')

  if (!lastResult) return <Navigate to="/diagnose" replace />

  const uploaded = formatUploaded(lastResult.createdAt, t('uploadedToday'))
  const low = Number(lastResult.confidence) < LOW_CONFIDENCE

  async function save() {
    if (!session) {
      navigate('/login', { state: { from: '/result' } })
      return
    }
    setSaving(true)
    setError('')
    try {
      const stored = await addDiagnosis({
        id: crypto.randomUUID(),
        crop: lastResult.crop,
        result: lastResult.result,
        confidence: lastResult.confidence,
        summary: lastResult.summary,
        see: lastResult.see,
        actions: lastResult.actions,
        photoName: lastResult.photoName,
        photoThumb: lastResult.photoThumb,
        created_at: lastResult.createdAt || new Date().toISOString(),
      })
      if (stored) setSaved(true)
    } catch (saveError) {
      setError(saveError.message || 'Could not save this diagnosis.')
    } finally {
      setSaving(false)
    }
  }

  function startNew() {
    setLastResult(null)
    navigate('/diagnose')
  }

  function retake() {
    const crop = lastResult.crop
    setLastResult(null)
    navigate('/diagnose', { state: { crop } })
  }

  return <div className="page">
    <div className="stepper" aria-label="Diagnosis steps">
      <span className="step done"><span className="step-num"><Check size={12} /></span> {t('chooseCrop')}</span>
      <span className="step-line" />
      <span className="step done"><span className="step-num"><Check size={12} /></span> {t('addPhoto')}</span>
      <span className="step-line" />
      <span className="step active"><span className="step-num">3</span> {t('resultStep')}</span>
    </div>

    <div className="result-grid">
      <aside className="photo-panel">
        {lastResult.photoPreview
          ? <img src={lastResult.photoPreview} alt={`${lastResult.crop} leaf`} />
          : <LeafPhoto />}
        <div className="photo-meta">
          <strong>{lastResult.crop} leaf</strong>
          <small>{uploaded}</small>
        </div>
      </aside>

      <section className="result-card">
        <DiagnosisSummary item={lastResult} />

        {saved && <p className="auth-success" role="status">{t('savedToHistory')} <button className="link small" type="button" onClick={() => navigate('/history')}>{t('history')} →</button></p>}
        {error && <p className="auth-error" role="alert">{error}</p>}

        <div className="result-actions">
          {saved
            ? <button className="btn btn-primary" type="button" onClick={() => navigate('/history')}>{t('viewAll')}</button>
            : low
              ? <>
                  <button className="btn btn-primary" type="button" onClick={retake}>{t('retakePhoto')}</button>
                  <button className="btn btn-outline" type="button" onClick={save} disabled={saving}>
                    {saving ? <LoaderCircle size={15} className="spin" /> : session ? t('saveAnyway') : t('signInToSave')}
                  </button>
                </>
              : <>
                  <button className="btn btn-primary" type="button" onClick={save} disabled={saving}>
                    {saving ? <LoaderCircle size={15} className="spin" /> : session ? t('saveToHistory') : t('signInToSave')}
                  </button>
                  <button className="btn btn-outline" type="button" onClick={startNew}>{t('newDiagnosis')}</button>
                </>}
        </div>
      </section>
    </div>
  </div>
}
