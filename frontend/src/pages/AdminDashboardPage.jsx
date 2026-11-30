import { useEffect, useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import { useApp } from '../context/app-context.js'
import { fetchAdminOverview } from '../lib/admin.js'

export default function AdminDashboardPage() {
  const { setupIssue } = useApp()
  const [state, setState] = useState({ loading: true, error: '', data: null })

  useEffect(() => {
    let active = true
    fetchAdminOverview()
      .then((data) => { if (active) setState({ loading: false, error: '', data }) })
      .catch((error) => { if (active) setState({ loading: false, error: error.message || 'Could not load admin data.', data: null }) })
    return () => { active = false }
  }, [])

  if (state.loading) return <div className="loading-state"><LoaderCircle size={16} className="spin" /> Loading…</div>

  const data = state.data
  const counts = data?.counts ?? { users: 0, diagnoses: 0, thisWeek: 0, aiErrors: 0 }
  const weeks = data?.weeks ?? []
  const maxWeek = Math.max(1, ...weeks.map((week) => week.count))

  return <>
    <h1>Admin Dashboard</h1>

    {(state.error || setupIssue) && <div className="notice-error">
      <b>Some admin data is unavailable.</b>
      <span>{state.error || setupIssue}</span>
    </div>}

    <div className="stats-grid">
      <article className="stat-card"><small>Registered users</small><b>{counts.users}</b></article>
      <article className="stat-card"><small>Saved diagnoses</small><b>{counts.diagnoses}</b></article>
      <article className="stat-card"><small>Analyses this week</small><b>{counts.thisWeek}</b></article>
      <article className="stat-card"><small>AI errors this week</small><b className="danger">{counts.aiErrors}</b></article>
    </div>

    <div className="chart-grid">
      <section className="chart-card">
        <h2>Analyses per week</h2>
        <div className="bar-chart">
          {weeks.map((week, index) => <div className="bar-col" key={week.label}>
            <div
              className={`bar${index === weeks.length - 1 ? ' last' : ''}`}
              style={{ height: `${week.count === 0 ? 2 : Math.max(6, Math.round((week.count / maxWeek) * 100))}%` }}
              title={`${week.count} analyses`}
            />
            <span className="bar-label">{week.label}</span>
          </div>)}
        </div>
      </section>

      <section className="chart-card">
        <h2>Most checked crops</h2>
        {data?.crops?.length
          ? <div className="crop-bars">
              {data.crops.map((row) => <div className="crop-bar-row" key={row.crop}>
                <span>{row.crop}</span>
                <div className="crop-bar"><i style={{ width: `${row.percent}%` }} /></div>
              </div>)}
            </div>
          : <p className="hint">No data yet.</p>}
      </section>
    </div>
  </>
}
