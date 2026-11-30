import { Navigate, useNavigate } from 'react-router-dom'
import { BookOpen, Clock, LoaderCircle, MessageCircle, ScanLine, Sprout } from 'lucide-react'
import { useApp } from '../context/app-context.js'
import { formatDate } from '../lib/ai.js'

export default function DashboardPage() {
  const { authLoading, session, guest, userName, diagnoses, t } = useApp()
  const navigate = useNavigate()

  if (authLoading) return <div className="loading-state"><LoaderCircle size={16} className="spin" /> {t('loading')}</div>
  if (!session && !guest) return <Navigate to="/login" replace state={{ from: '/dashboard' }} />

  const recent = diagnoses.slice(0, 3)

  return <div className="page">
    <div className="dash-hello">
      <h1>{t('hello')}, {userName || 'farmer'}</h1>
      <p>{t('todayQuestion')}</p>
    </div>

    <div className="quick-grid">
      <button className="quick-card primary" type="button" onClick={() => navigate('/diagnose')}>
        <span className="quick-head"><span className="quick-icon"><ScanLine size={17} /></span><strong>{t('cardDiagnose')}</strong></span>
        <small>{t('cardDiagnoseText')}</small>
      </button>
      <button className="quick-card" type="button" onClick={() => navigate('/guidance')}>
        <span className="quick-head"><span className="quick-icon"><BookOpen size={17} /></span><strong>{t('cardGuidance')}</strong></span>
        <small>{t('cardGuidanceText')}</small>
      </button>
      <button className="quick-card" type="button" onClick={() => navigate('/chat')}>
        <span className="quick-head"><span className="quick-icon"><MessageCircle size={17} /></span><strong>{t('cardChat')}</strong></span>
        <small>{t('cardChatText')}</small>
      </button>
      <button className="quick-card" type="button" onClick={() => navigate(session ? '/history' : '/login')}>
        <span className="quick-head"><span className="quick-icon"><Clock size={17} /></span><strong>{t('cardHistory')}</strong></span>
        <small>{t('cardHistoryText')}</small>
      </button>
    </div>

    <div className="recent-grid">
      <section className="panel">
        <div className="panel-head">
          <h2>{t('recentDiagnoses')}</h2>
          {diagnoses.length > 0 && <button className="link small" type="button" onClick={() => navigate('/history')}>{t('viewAll')}</button>}
        </div>
        {recent.length === 0
          ? <div className="empty-state">{t('noDiagnoses')}</div>
          : <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr><th>{t('date')}</th><th>{t('crop')}</th><th>{t('result')}</th><th>{t('confidence')}</th></tr>
                </thead>
                <tbody>
                  {recent.map((item) => <tr key={item.id}>
                    <td>{formatDate(item.created_at)}</td>
                    <td>{item.crop}</td>
                    <td><strong>{item.result}</strong></td>
                    <td>{item.confidence}%</td>
                  </tr>)}
                </tbody>
              </table>
            </div>}
      </section>

      <aside className="tip-card">
        <div>
          <h2><Sprout size={16} /> {t('farmingTip')}</h2>
          <p>{t('tipText')}</p>
        </div>
        <small>{t('tipNote')}</small>
      </aside>
    </div>
  </div>
}
