import { Link } from 'react-router-dom'
import { useApp } from '../context/app-context.js'

export default function NotFoundPage() {
  const { t } = useApp()
  return <div className="page">
    <div className="notfound-card">
      <h1>{t('notFound')}</h1>
      <p>{t('notFoundText')}</p>
      <Link className="btn btn-primary" to="/">{t('goHome')}</Link>
    </div>
  </div>
}
