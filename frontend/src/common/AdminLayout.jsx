import { NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom'
import { BarChart3, BookOpen, Feather, LoaderCircle, LogOut, Settings, Users } from 'lucide-react'
import { useApp } from '../context/app-context.js'
import { initials } from '../lib/ai.js'

const links = [
  { to: '/admin', label: 'Dashboard', icon: BarChart3, end: true },
  { to: '/admin/knowledge-base', label: 'Knowledge Base', icon: BookOpen },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/settings', label: 'Site Settings', icon: Settings },
]

export default function AdminLayout() {
  const { authLoading, session, profileLoaded, isAdmin, userName, signOut, t } = useApp()
  const navigate = useNavigate()

  if (authLoading || (session && !profileLoaded)) return <div className="loading-state"><LoaderCircle size={16} className="spin" /> {t('loading')}</div>
  if (!session || !isAdmin) return <Navigate to="/admin/login" replace />

  async function logOut() {
    await signOut()
    navigate('/admin/login')
  }

  return <div className="admin-shell">
    <aside className="admin-sidebar">
      <NavLink className="admin-brand" to="/admin">
        <span className="admin-brand-mark"><Feather size={16} /></span>
        <span>
          <strong>Smart Agri</strong>
          <small>Admin panel</small>
        </span>
      </NavLink>

      <nav className="admin-nav" aria-label="Admin navigation">
        {links.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} className={({ isActive }) => (isActive ? 'active' : '')}>
          <Icon size={16} /> <span>{label}</span>
        </NavLink>)}
      </nav>

      <button className="admin-logout" type="button" onClick={logOut}>
        <LogOut size={15} /> <span>{t('logOut')}</span>
      </button>
    </aside>

    <div className="admin-main">
      <div className="admin-topbar">
        <span className="admin-user">
          <span className="user-avatar">{initials(userName, session.user.email)}</span>
          {userName || session.user.email}
        </span>
      </div>
      <main className="admin-page">
        <Outlet />
      </main>
    </div>
  </div>
}
