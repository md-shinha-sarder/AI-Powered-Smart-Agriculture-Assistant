import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Feather, History, LogIn, MessageCircle, ScanLine, UserRound, House, Sprout } from 'lucide-react'
import { useApp } from '../context/app-context.js'
import { initials } from '../lib/ai.js'

export default function Header() {
  const { session, profile, guest, userName, language, setLanguage, t, isAdmin } = useApp()
  const navigate = useNavigate()
  const signedIn = Boolean(session)

  const links = signedIn
    ? [
        { to: '/', label: t('home'), end: true },
        { to: '/dashboard', label: t('dashboard') },
        { to: '/diagnose', label: t('diagnose') },
        { to: '/guidance', label: t('guidance') },
        { to: '/chat', label: t('chat') },
        { to: '/history', label: t('history') },
      ]
    : [
        { to: '/', label: t('home'), end: true },
        { to: '/diagnose', label: t('diagnose') },
        { to: '/guidance', label: t('guidance') },
        { to: '/chat', label: t('chat') },
      ]

  return <>
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand" to="/">
          <span className="brand-mark"><Feather size={17} /></span>
          <span className="brand-text">Smart Agri Assistant</span>
        </Link>

        <nav className="site-nav" aria-label="Main navigation">
          {links.map((link) => <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) => (isActive ? 'nav-active' : '')}
          >{link.label}</NavLink>)}
          {isAdmin && <NavLink to="/admin" className={({ isActive }) => (isActive ? 'nav-active' : '')}>{t('admin')}</NavLink>}
        </nav>

        <div className="header-actions">
          <div className="lang-toggle" role="group" aria-label="Language">
            <button type="button" className={language === 'English' ? 'lang-on' : ''} onClick={() => setLanguage('English')}>EN</button>
            <span aria-hidden="true">|</span>
            <button type="button" className={language === 'Bangla' ? 'lang-on' : ''} onClick={() => setLanguage('Bangla')}>BN</button>
          </div>

          {signedIn
            ? <Link className="user-chip" to="/profile" title={t('profile')}>
              <span className="user-avatar">{initials(userName, session?.user?.email)}</span>
              <span className="user-name">{userName || profile?.email}</span>
            </Link>
            : guest
              ? <>
                <span className="guest-chip">{t('guest')}</span>
                <button className="btn btn-outline btn-sm" type="button" onClick={() => navigate('/login')}>{t('logIn')}</button>
              </>
              : <>
                <button className="btn btn-outline btn-sm" type="button" onClick={() => navigate('/login')}>{t('logIn')}</button>
                <button className="btn btn-primary btn-sm" type="button" onClick={() => navigate('/register')}>{t('register')}</button>
              </>}
        </div>
      </div>
    </header>

    <nav className="tabbar" aria-label="Mobile navigation">
      <NavLink to="/" end className={({ isActive }) => (isActive ? 'tab-active' : '')}><House size={18} /><span>{t('home')}</span></NavLink>
      <NavLink to="/diagnose" className={({ isActive }) => (isActive ? 'tab-active' : '')}><ScanLine size={18} /><span>{t('diagnose')}</span></NavLink>
      <NavLink to="/guidance" className={({ isActive }) => (isActive ? 'tab-active' : '')}><Sprout size={18} /><span>{t('guidance')}</span></NavLink>
      <NavLink to="/chat" className={({ isActive }) => (isActive ? 'tab-active' : '')}><MessageCircle size={18} /><span>{t('chat')}</span></NavLink>
      <NavLink to="/history" className={({ isActive }) => (isActive ? 'tab-active' : '')}><History size={18} /><span>{t('history')}</span></NavLink>
      {signedIn
        ? <NavLink to="/profile" className={({ isActive }) => (isActive ? 'tab-active' : '')}><UserRound size={18} /><span>{t('profile')}</span></NavLink>
        : <Link to="/login" className={(guest ? 'tab-active' : '')}><LogIn size={18} /><span>{t('logIn')}</span></Link>}
    </nav>
  </>
}
