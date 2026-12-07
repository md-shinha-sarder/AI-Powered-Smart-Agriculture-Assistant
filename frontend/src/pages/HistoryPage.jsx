import { useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { LoaderCircle, Trash2 } from 'lucide-react'
import { useApp } from '../context/app-context.js'
import { formatDate } from '../lib/ai.js'
import LeafPhoto from '../common/LeafPhoto.jsx'

const PAGE_SIZE = 5

export default function HistoryPage() {
  const { authLoading, session, diagnoses, diagnosesLoading, supportedCrops, deleteDiagnosis, t } = useApp()
  const [crop, setCrop] = useState('All')
  const [sort, setSort] = useState('newest')
  const [page, setPage] = useState(1)
  const [pending, setPending] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const filtered = useMemo(() => {
    const list = diagnoses
      .filter((item) => crop === 'All' || item.crop === crop)
      .sort((a, b) => {
        const left = new Date(a.created_at || a.createdAt).getTime()
        const right = new Date(b.created_at || b.createdAt).getTime()
        return sort === 'newest' ? right - left : left - right
      })
    return list
  }, [diagnoses, crop, sort])

  if (authLoading) return <div className="loading-state"><LoaderCircle size={16} className="spin" /> {t('loading')}</div>
  if (!session) return <Navigate to="/login" replace state={{ from: '/history' }} />

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount)
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  async function confirmDelete() {
    if (!pending) return
    setDeleting(true)
    await deleteDiagnosis(pending.id)
    setDeleting(false)
    setPending(null)
    setPage(1)
  }

  return <>
    <div className="page">
    <div className="page-head">
      <div>
        <h1>{t('historyTitle')}</h1>
        <p>{diagnoses.length} {t('savedDiagnoses')}</p>
      </div>
      <div className="filters">
        <select className="select" value={crop} onChange={(event) => { setCrop(event.target.value); setPage(1) }} aria-label={t('filterCrop')}>
          <option value="All">{t('filterCrop')}</option>
          {supportedCrops.map((item) => <option key={item.crop_id} value={item.name_en}>{item.name_en}</option>)}
        </select>
        <select className="select" value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort order">
          <option value="newest">{t('newestFirst')}</option>
          <option value="oldest">{t('oldestFirst')}</option>
        </select>
      </div>
    </div>

    <section className="card history-card">
      {diagnosesLoading
        ? <div className="loading-state"><LoaderCircle size={16} className="spin" /> {t('loading')}</div>
        : visible.length === 0
          ? <div className="empty-state">{diagnoses.length === 0 ? t('noDiagnoses') : 'No diagnoses match this filter.'}</div>
          : <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr><th>{t('photo')}</th><th>{t('crop')}</th><th>{t('result')}</th><th>{t('confidence')}</th><th>{t('date')}</th><th>{t('actions')}</th></tr>
                </thead>
                <tbody>
                  {visible.map((item) => {
                    const thumb = item.image_url || item.photoThumb || item.photo_thumb
                    const created = item.created_at || item.createdAt
                    return <tr key={item.id}>
                      <td>{thumb ? <img className="thumb" src={thumb} alt={`${item.crop} leaf`} /> : <LeafPhoto className="thumb" />}</td>
                      <td>{item.crop}</td>
                      <td><strong>{item.result}</strong></td>
                      <td>{item.confidence}%</td>
                      <td>{formatDate(created)}</td>
                      <td>
                        <div className="row-actions">
                          <Link className="btn btn-outline btn-sm" to={`/history/${item.id}`}>{t('view')}</Link>
                          <button className="btn btn-danger btn-sm" type="button" onClick={() => setPending(item)}>{t('delete')}</button>
                        </div>
                      </td>
                    </tr>
                  })}
                </tbody>
              </table>
            </div>}
      {filtered.length > PAGE_SIZE && <div className="pagination">Page {safePage} of {pageCount}</div>}
    </section>
    </div>

    {pending && <div className="confirm-overlay" role="dialog" aria-modal="true" aria-labelledby="delete-title">
    <div className="confirm-card">
      <h2 id="delete-title">{t('deleteTitle')}</h2>
      <p>{t('deleteText')}</p>
      <div className="confirm-actions">
        <button className="btn btn-outline" type="button" onClick={() => setPending(null)} disabled={deleting}>{t('cancel')}</button>
        <button className="btn btn-danger-solid" type="button" onClick={confirmDelete} disabled={deleting}>
          {deleting ? <LoaderCircle size={14} className="spin" /> : <Trash2 size={14} />} {t('delete')}
        </button>
      </div>
    </div>
  </div>}
  </>
}
