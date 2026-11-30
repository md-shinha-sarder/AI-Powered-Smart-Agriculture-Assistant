import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookOpen, Droplets, Feather, Leaf, ScanLine } from 'lucide-react'
import { useApp } from '../context/app-context.js'
import { cropGuidance, crops } from '../lib/ai.js'

export default function GuidancePage() {
  const { t } = useApp()
  const navigate = useNavigate()
  const [crop, setCrop] = useState('Rice')
  const guide = cropGuidance[crop]

  return <div className="page">
    <div className="page-head">
      <div>
        <h1>{t('guidanceTitle')}</h1>
        <p>{t('guidanceSub')}</p>
      </div>
    </div>

    <div className="crop-tabs" role="tablist" aria-label="Crops">
      {crops.map((name) => <button
        key={name}
        type="button"
        role="tab"
        aria-selected={crop === name}
        className={`crop-tab${crop === name ? ' active' : ''}`}
        onClick={() => setCrop(name)}
      >{name}</button>)}
    </div>

    <div className="guidance-grid">
      <article className="guidance-card">
        <h2><Feather size={16} /> {t('fertilizer')}</h2>
        <ul>{guide.fertilizer.map((line) => <li key={line}>{line}</li>)}</ul>
      </article>
      <article className="guidance-card">
        <h2><Droplets size={16} /> {t('watering')}</h2>
        <ul>{guide.watering.map((line) => <li key={line}>{line}</li>)}</ul>
      </article>
      <article className="guidance-card">
        <h2><BookOpen size={16} /> {t('cultivation')}</h2>
        <ul>{guide.cultivation.map((line) => <li key={line}>{line}</li>)}</ul>
      </article>
    </div>

    <div className="disease-band">
      <div>
        <h2>{t('commonDiseases')} {crop}</h2>
        <div className="disease-chips">
          {guide.diseases.map((name) => <span className="chip" key={name}><Leaf size={11} /> {name}</span>)}
        </div>
      </div>
      <button className="btn btn-primary" type="button" onClick={() => navigate('/diagnose', { state: { crop } })}>
        <ScanLine size={15} /> {t('checkLeaf')}
      </button>
    </div>
  </div>
}
