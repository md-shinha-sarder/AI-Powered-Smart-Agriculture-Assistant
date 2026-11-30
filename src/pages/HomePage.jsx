import { Link, useNavigate } from 'react-router-dom'
import { Camera, MessageCircle, ScanLine, Sprout } from 'lucide-react'
import { useApp } from '../context/app-context.js'
import LeafPhoto from '../common/LeafPhoto.jsx'

export default function HomePage() {
  const { session, t } = useApp()
  const navigate = useNavigate()

  return <div className="page home-page">
    <section className="home-hero">
      <div className="home-copy">
        <h1>{t('heroTitleA')}<br />{t('heroTitleB')}</h1>
        <p>{t('heroText')}</p>
        <div className="home-actions">
          <button className="btn btn-primary btn-lg" type="button" onClick={() => navigate('/diagnose')}>{t('diagnoseLeaf')}</button>
          <button className="btn btn-outline btn-lg" type="button" onClick={() => navigate(session ? '/dashboard' : '/register')}>
            {session ? t('dashboard') : t('register')}
          </button>
        </div>
      </div>

      <aside className="example-card">
        <div className="example-shot"><LeafPhoto className="leaf-photo" /></div>
        <div className="example-info">
          <small>{t('likelyResult')}</small>
          <strong>Rice Blast</strong>
          <div className="confidence-row"><span>{t('confidence')}</span><b>87%</b></div>
          <div className="confidence-bar"><i style={{ width: '87%' }} /></div>
          <span className="badge-early">{t('earlyInfo')}</span>
        </div>
        <span className="example-caption">{t('exampleResult')}</span>
      </aside>

      <section className="feature-row">
        <article className="feature-card">
          <span className="feature-icon"><Camera size={18} /></span>
          <div><strong>{t('featurePhoto')}</strong><p>{t('featurePhotoText')}</p></div>
        </article>
        <article className="feature-card">
          <span className="feature-icon"><Sprout size={18} /></span>
          <div><strong>{t('featureGuide')}</strong><p>{t('featureGuideText')}</p></div>
        </article>
        <article className="feature-card">
          <span className="feature-icon"><MessageCircle size={18} /></span>
          <div><strong>{t('featureChat')}</strong><p>{t('featureChatText')}</p></div>
        </article>
      </section>
    </section>

    <div className="home-links">
      <Link className="link" to="/diagnose"><ScanLine size={14} /> {t('diagnoseLeaf')}</Link>
      <Link className="link" to="/guidance">{t('guidance')}</Link>
      <Link className="link" to="/chat">{t('chat')}</Link>
    </div>

    <p className="note-box">{t('landingNote')}</p>
  </div>
}
