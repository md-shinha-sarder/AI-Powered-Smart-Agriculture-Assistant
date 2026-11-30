import { AlertTriangle } from 'lucide-react'
import { useApp } from '../context/app-context.js'

export const LOW_CONFIDENCE = 60

export default function DiagnosisSummary({ item }) {
  const { t } = useApp()
  const low = Number(item.confidence) < LOW_CONFIDENCE
  const healthy = String(item.result).toLowerCase() === 'healthy'
  const see = Array.isArray(item.see) ? item.see.filter(Boolean) : []
  const actions = Array.isArray(item.actions) ? item.actions.filter(Boolean) : []
  const nextSteps = actions.length
    ? actions
    : [
        'Take a clearer photo in daylight, one leaf, close up.',
        'Show the leaf to a local agricultural extension officer.',
        'Do not spray anything until you are sure.',
      ]

  return <>
    {low && <div className="warn-box">
      <AlertTriangle size={18} />
      <div>
        <strong>{t('notSure')}</strong>
        <span>{t('notSureText')}</span>
      </div>
    </div>}

    <small className="confidence-label">{low ? t('possibleResult') : t('likelyResult')}</small>
    <div className="result-title-row">
      <h1>{item.result}</h1>
      {low
        ? <span className="badge badge-low">{t('lowConfidence')}</span>
        : !healthy && <span className="badge badge-found">{t('diseaseFound')}</span>}
    </div>

    <div className="confidence-label">{t('confidence')} <b>{item.confidence}%</b></div>
    <div className={`confidence-bar${low ? ' low' : ''}`}>
      <i style={{ width: `${Math.max(0, Math.min(100, Number(item.confidence) || 0))}%` }} />
    </div>

    {low
      ? <section className="result-section">
          <h2>{t('whatToDoNext')}</h2>
          <ul className="bullet-list">{nextSteps.map((line) => <li key={line}>{line}</li>)}</ul>
        </section>
      : <>
          <section className="result-section">
            <h2>{t('whatWeSee')}</h2>
            <p>{item.summary || 'No detailed description was returned for this photo.'}</p>
            {see.length > 0 && <ul className="bullet-list" style={{ marginTop: 7 }}>{see.map((line) => <li key={line}>{line}</li>)}</ul>}
          </section>
          <section className="result-section">
            <h2>{t('whatYouCanDo')}</h2>
            {actions.length > 0
              ? <ul className="bullet-list">{actions.map((line) => <li key={line}>{line}</li>)}</ul>
              : <p>Keep the field clean, avoid overwatering and watch the plant for the next few days.</p>}
          </section>
        </>}

    <p className="note-warn">{t('resultNote')}</p>
  </>
}
