import { Link, Outlet, useLocation } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import Header from './Header.jsx'
import Footer from './Footer.jsx'
import { useApp } from '../context/app-context.js'

export default function SiteLayout() {
  const { session, guest, setupIssue, t } = useApp()
  const { pathname } = useLocation()
  const showGuestBanner = guest && !session && (pathname === '/dashboard' || pathname === '/history')

  return <div className="app-shell">
    <Header />
    <main className="site-main">
      {setupIssue && <div className="setup-banner" role="status"><ShieldCheck size={15} /><span>{setupIssue}</span></div>}
      {showGuestBanner && <div className="guest-banner" role="status">
        <span>{t('guestBanner')}</span>
        <Link to="/login">{t('signInToSave')} →</Link>
      </div>}
      <Outlet />
    </main>
    <Footer />
  </div>
}
