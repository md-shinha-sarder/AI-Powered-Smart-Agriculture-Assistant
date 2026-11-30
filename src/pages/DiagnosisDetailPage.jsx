import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, LoaderCircle, Trash2 } from 'lucide-react'
import { useApp } from '../context/app-context.js'
import { formatDate, formatDateTime } from '../lib/ai.js'
import LeafPhoto from '../common/LeafPhoto.jsx'
import DiagnosisSummary from '../common/DiagnosisSummary.jsx'

export default function DiagnosisDetailPage() {
  const { authLoading, session, diagnoses, diagnosesLoading, deleteDiagnosis, t } = useApp()
  const { id } = useParams()
  const navigate = useNavigate()
  const [pending, setPending] = useState(false)
  const [deleting, setDeleting] = useState(false)

  if (authLoading) return <div className="loading-state"><LoaderCircle size={16} className="spin" /> {t('loading')}</div>
  if (!session) return <Navigate to="/login" replace state={{ from: `/history/${id}` }} />

  const item = diagnoses.find((entry) => entry.id === id)

  if (!item && diagnosesLoading) return <div className="loading-state"><LoaderCircle size={16} className="spin" /> {t('loading')}</div>

  if (!item) return <div className="page">
    <div className="notfound-card">
      <h1>{t('notFound')}</h1>
      <p>This saved diagnosis could not be found.</p>
      <Link className="btn btn-primary" to="/history">{t('back')}</Link>
    </div>
  </div>

  const created = item.created_at || item.createdAt
  const thumb = item.photoThumb || item.photo_thumb
  const normalized = {
    ...item,
    see: item.see ?? [],
    actions: item.actions ?? [],
  }

  async function confirmDelete() {
    setDeleting(true)
    await deleteDiagnosis(item.id)
    setDeleting(false)
    navigate('/history')
  }

  return <>
    <div className="page">
      <div className="breadcrumb">
        <Link to="/history">{t('history')}</Link>
        <span>/</span>
        <span>{item.crop}, {formatDate(created)}</span>
      </div>

      <div className="result-grid">
        <aside className="photo-panel">
          {thumb ? <img src={thumb} alt={`${item.crop} leaf`} /> : <LeafPhoto />}
          <div className="photo-meta">
            <strong>{item.crop} leaf</strong>
            <small>{t('savedOn')} {formatDateTime(created)}</small>
          </div>
        </aside>

        <section className="result-card">
          <DiagnosisSummary item={normalized} />
          <div className="result-actions">
            <button className="btn btn-outline" type="button" onClick={() => navigate(-1)}>
              <ArrowLeft size={14} /> {t('back')}
            </button>
            <button className="btn btn-danger" type="button" onClick={() => setPending(true)}>
              <Trash2 size={14} /> {t('delete')}
            </button>
          </div>
        </section>
      </div>
    </div>

    {pending && <div className="confirm-overlay" role="dialog" aria-modal="true" aria-labelledby="detail-delete-title">
      <div className="confirm-card">
        <h2 id="detail-delete-title">{t('deleteTitle')}</h2>
        <p>{t('deleteText')}</p>
        <div className="confirm-actions">
          <button className="btn btn-outline" type="button" onClick={() => setPending(false)} disabled={deleting}>{t('cancel')}</button>
          <button className="btn btn-danger-solid" type="button" onClick={confirmDelete} disabled={deleting}>
            {deleting ? <LoaderCircle size={14} className="spin" /> : <Trash2 size={14} />} {t('delete')}
          </button>
        </div>
      </div>
    </div>}
  </>
}
