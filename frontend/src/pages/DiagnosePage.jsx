import { useEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { AlertTriangle, Camera, Feather, LoaderCircle, Upload } from 'lucide-react'
import { useApp } from '../context/app-context.js'
import { analyzeLeaf, prepareImage } from '../lib/ai.js'

export default function DiagnosePage() {
  const { language, supportedCrops, t, setLastResult } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const fileInput = useRef(null)
  const cameraInput = useRef(null)

  const initialCrop = supportedCrops.find((c) => c.name_en === location.state?.crop) || supportedCrops[0]
  const [selectedCrop, setSelectedCrop] = useState(initialCrop)
  const [photo, setPhoto] = useState(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)

  const activeCrop = supportedCrops.find(
    (c) => c.crop_id === selectedCrop?.crop_id || c.name_en === selectedCrop?.name_en,
  ) || supportedCrops[0]

  useEffect(() => {
    setLastResult(null)
  }, [setLastResult])

  async function pickFile(file) {
    if (!file) return
    setError('')
    try {
      const prepared = await prepareImage(file)
      setPhoto({ ...prepared, name: file.name || 'leaf.jpg' })
    } catch (pickError) {
      setPhoto(null)
      setError(pickError.message)
    }
  }

  async function analyze() {
    if (!photo || analyzing || !activeCrop) return
    setAnalyzing(true)
    setError('')
    try {
      const result = await analyzeLeaf({
        cropId: activeCrop.crop_id,
        crop: activeCrop.name_en,
        image: { data: photo.data, mimeType: photo.mimeType },
        language,
      })
      setLastResult({
        ...result,
        crop: activeCrop.name_en,
        crop_id: activeCrop.crop_id,
        photoPreview: photo.preview,
        photoThumb: photo.thumb,
        photoName: photo.name,
        createdAt: new Date().toISOString(),
      })
      navigate('/result')
    } catch (analyzeError) {
      setError(analyzeError.message || 'The AI service is unavailable.')
    } finally {
      setAnalyzing(false)
    }
  }

  function onDrop(event) {
    event.preventDefault()
    setDragging(false)
    pickFile(event.dataTransfer.files?.[0])
  }

  return <div className="page">
    <div className="stepper" aria-label="Diagnosis steps">
      <span className="step done"><span className="step-num">1</span> {t('chooseCrop')}</span>
      <span className="step-line" />
      <span className="step active"><span className="step-num">2</span> {t('addPhoto')}</span>
      <span className="step-line" />
      <span className="step"><span className="step-num">3</span> {t('resultStep')}</span>
    </div>

    <div className="diagnose-grid">
      <section className="step-card">
        <h2>{t('step1')}</h2>
        <div className="crop-grid">
          {supportedCrops.map((item) => <button
            key={item.crop_id}
            type="button"
            className={`crop-chip${activeCrop?.crop_id === item.crop_id ? ' active' : ''}`}
            onClick={() => setSelectedCrop(item)}
          >
            <Feather size={13} /> {language === 'Bangla' ? (item.name_bn || item.name_en) : item.name_en}
          </button>)}
        </div>
        <p className="supported">{t('supported')}</p>
      </section>

      <section className="step-card">
        <h2>{t('step2')}</h2>

        {error && <div className="error-alert" role="alert">
          <AlertTriangle size={18} />
          <div>
            <b>{t('aiErrorTitle')}</b>
            <span>{error || t('aiErrorText')}</span>
          </div>
        </div>}

        <input
          ref={fileInput}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          hidden
          onChange={(event) => { pickFile(event.target.files?.[0]); event.target.value = '' }}
        />
        <input
          ref={cameraInput}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(event) => { pickFile(event.target.files?.[0]); event.target.value = '' }}
        />

        <div
          className={`dropzone${photo ? ' has-photo' : ''}${dragging ? ' dragging' : ''}`}
          onClick={() => fileInput.current?.click()}
          onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') fileInput.current?.click() }}
        >
          {photo
            ? <>
                <img className="photo-preview" src={photo.preview} alt="Selected leaf" />
                <span className="photo-caption">{photo.name}</span>
              </>
            : <>
                <Upload size={30} strokeWidth={1.6} />
                <span>{t('dropText')}</span>
              </>}
        </div>

        {error
          ? <>
              <div className="drop-actions">
                <button className="btn btn-primary" type="button" onClick={analyze} disabled={analyzing}>
                  {analyzing ? <LoaderCircle size={15} className="spin" /> : t('tryAgain')}
                </button>
                <button className="btn btn-outline" type="button" onClick={() => fileInput.current?.click()}>{t('chooseAnother')}</button>
              </div>
              <p className="selected-note">{t('stillSelected')}</p>
            </>
          : <>
              <div className="drop-actions">
                <button className="btn btn-outline" type="button" onClick={() => fileInput.current?.click()}>
                  <Upload size={14} /> {t('uploadPhoto')}
                </button>
                <button className="btn btn-outline" type="button" onClick={() => cameraInput.current?.click()}>
                  <Camera size={14} /> {t('useCamera')}
                </button>
              </div>
              <p className="photo-tips">{t('photoTips')}</p>
              <button className="btn btn-primary analyze-btn" type="button" onClick={analyze} disabled={!photo || analyzing}>
                {analyzing ? <><LoaderCircle size={15} className="spin" /> {t('analyzing')}</> : t('analyze')}
              </button>
            </>}
      </section>
    </div>
  </div>
}
