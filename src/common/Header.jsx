import { Sprout } from 'lucide-react'

export default function Header({ page, navigate, language, setLanguage, user = null, admin = false }) {
  const nav = admin
    ? [['admin-dashboard', 'Dashboard'], ['admin-knowledge', 'Knowledge Base'], ['admin-users', 'Users']]
    : user
      ? [['dashboard', 'Dashboard'], ['diagnose', 'Diagnose'], ['guidance', 'Guidance'], ['chat', 'Chat'], ['history', 'History']]
      : [['home', 'Home'], ['diagnose', 'Diagnose'], ['guidance', 'Guidance'], ['chat', 'Chat']]

  return <header className="public-header user-header">
    <button className="brand brand-button" onClick={() => navigate(admin ? 'admin-dashboard' : 'home')}>
      <Sprout size={20} strokeWidth={2.4} /><span>Smart Agri Assistant</span>
    </button>
    <nav>
      {nav.map(([id, label]) => <button key={id} className={page === id ? 'active' : ''} onClick={() => navigate(id)}>{label}</button>)}
    </nav>
    <div className="header-actions">
      {!admin && <button className="language" onClick={() => setLanguage(language === 'BN | EN' ? 'EN | BN' : 'BN | EN')}>{language}</button>}
      {user ? <><button className="avatar-button" onClick={() => navigate(admin ? 'admin-dashboard' : 'profile')}>{user.name?.charAt(0)?.toUpperCase() || 'U'}</button><button className="header-profile" onClick={() => navigate(admin ? 'admin-dashboard' : 'profile')}>{user.name || user.email}</button></> : <><button className="btn-outline" onClick={() => navigate('login')}>Log in</button><button className="btn-green" onClick={() => navigate('admin-login')}>Admin</button></>}
    </div>
  </header>
}
