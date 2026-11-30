import { useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AlertTriangle, Camera, Feather, LoaderCircle, Upload } from 'lucide-react'
import { useApp } from '../context/app-context.js'
import { analyzeLeaf, crops, prepareImage } from '../lib/ai.js'

export default function DiagnosePage() {
  const { authLoading, session, guest, t, setLastResult, logAiError } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const fileInput = useRef(null)
  const cameraInput = useRef(null)

  const [crop, setCrop] = useState(location.state?.crop && crops.includes(location.state.crop) ? location.state.crop : 'Rice')
  const [photo, setPhoto] = useState(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [error, setError] = useState('')
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    setLastResult(null)
  }, [setLastResult])

  /* Diagnose is open to everyone — guests, visitors and signed-in users */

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
    if (!photo || analyzing) return
    setAnalyzing(true)
    setError('')
    try {
      const result = await analyzeLeaf({ crop, image: { data: photo.data, mimeType: photo.mimeType } })
      setLastResult({
        ...result,
        crop,
        photoPreview: photo.preview,
        photoThumb: photo.thumb,
        photoName: photo.name,
        createdAt: new Date().toISOString(),
      })
      navigate('/result')
    } catch (analyzeError) {
      setError(analyzeError.message || 'The AI service is unavailable.')
      logAiError({ crop, message: analyzeError.message || 'Unknown AI error' })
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
          {crops.map((name) => <button
            key={name}
            type="button"
            className={`crop-chip${crop === name ? ' active' : ''}`}
            onClick={() => setCrop(name)}
          >
            <Feather size={13} /> {name}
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
            <span>{t('aiErrorText')}</span>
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
