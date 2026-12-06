import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BookOpen, Droplets, Feather, Leaf, ScanLine } from 'lucide-react'
import { useApp } from '../context/app-context.js'
import { cropGuidance, fetchCropGuidance } from '../lib/ai.js'

export default function GuidancePage() {
  const { language, supportedCrops, t } = useApp()
  const navigate = useNavigate()
  const [selectedCrop, setSelectedCrop] = useState(supportedCrops[0] || { crop_id: 1, name_en: 'Rice', name_bn: 'ধান' })
  const [remoteGuide, setRemoteGuide] = useState(null)

  const langCode = language === 'Bangla' ? 'bn' : 'en'
  const activeCrop = supportedCrops.find((c) => c.crop_id === selectedCrop.crop_id || c.name_en === selectedCrop.name_en) || supportedCrops[0]

  useEffect(() => {
    if (!activeCrop) return
    let active = true
    fetchCropGuidance(activeCrop.crop_id, langCode)
      .then((data) => {
        if (!active) return
        setRemoteGuide({
          fertilizer: (data.guidance?.fertilizer || []).map((item) => item.content || item.content_en),
          watering: (data.guidance?.watering || []).map((item) => item.content || item.content_en),
          cultivation: (data.guidance?.cultivation || []).map((item) => item.content || item.content_en),
          diseases: (data.diseases || []).map((d) => d.name || d.name_en),
        })
      })
      .catch(() => {
        if (active) setRemoteGuide(null)
      })
    return () => { active = false }
  }, [activeCrop, langCode])

  const fallback = cropGuidance[activeCrop?.name_en] || cropGuidance.Rice
  const guide = remoteGuide || fallback

  return <div className="page">
    <div className="page-head">
      <div>
        <h1>{t('guidanceTitle')}</h1>
        <p>{t('guidanceSub')}</p>
      </div>
    </div>

    <div className="crop-tabs" role="tablist" aria-label="Crops">
      {supportedCrops.map((item) => <button
        key={item.crop_id}
        type="button"
        role="tab"
        aria-selected={activeCrop?.crop_id === item.crop_id}
        className={`crop-tab${activeCrop?.crop_id === item.crop_id ? ' active' : ''}`}
        onClick={() => setSelectedCrop(item)}
      >{langCode === 'bn' ? (item.name_bn || item.name_en) : item.name_en}</button>)}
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
        <h2>{t('commonDiseases')} {langCode === 'bn' ? (activeCrop?.name_bn || activeCrop?.name_en) : activeCrop?.name_en}</h2>
        <div className="disease-chips">
          {guide.diseases.map((name) => <span className="chip" key={name}><Leaf size={11} /> {name}</span>)}
        </div>
      </div>
      <button className="btn btn-primary" type="button" onClick={() => navigate('/diagnose', { state: { crop: activeCrop?.name_en } })}>
        <ScanLine size={15} /> {t('checkLeaf')}
      </button>
    </div>
  </div>
}
