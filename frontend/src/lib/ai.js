import { apiBaseUrl, apiRequest, getAuthToken } from './api.js'

export const crops = ['Rice', 'Potato', 'Tomato', 'Brinjal', 'Maize', 'Jute']

export const stages = ['Seedling', 'Vegetative', 'Flowering', 'Fruiting / grain filling', 'Harvest']

export const cropGuidance = {
  Rice: {
    fertilizer: [
      'Mix well-rotted compost into the soil before planting.',
      'Add fertilizer in small amounts at several growth stages.',
      'Do not over-feed with nitrogen.',
    ],
    watering: [
      'Keep the field moist in the early growth stage.',
      'Water in the morning when possible.',
      'Drain extra water after heavy rain.',
    ],
    cultivation: [
      'Choose healthy seedlings and clean seed.',
      'Keep enough space between plants.',
      'Check leaves every few days.',
    ],
    diseases: ['Rice Blast', 'Brown Spot', 'Bacterial Leaf Blight'],
  },
  Potato: {
    fertilizer: [
      'Use compost or farmyard manure before planting.',
      'Apply potash in a split dose at earthing up.',
      'Avoid too much nitrogen, which favours leaf growth over tubers.',
    ],
    watering: [
      'Keep soil evenly moist but never waterlogged.',
      'Water early in the day so leaves dry before night.',
      'Stop watering about a week before harvest.',
    ],
    cultivation: [
      'Earth up rows so tubers stay covered.',
      'Use certified disease-free seed tubers.',
      'Rotate with a non-potato crop each season.',
    ],
    diseases: ['Late Blight', 'Early Blight', 'Black Scurf'],
  },
  Tomato: {
    fertilizer: [
      'Prepare the bed with compost before transplanting.',
      'Feed lightly after flowering begins.',
      'Avoid excess nitrogen that causes leafy plants with few fruits.',
    ],
    watering: [
      'Water at the base, not on the leaves.',
      'Keep moisture steady to reduce fruit cracking.',
      'Water in the morning so the canopy dries.',
    ],
    cultivation: [
      'Stake plants and prune lower leaves for airflow.',
      'Remove weeds around the stem.',
      'Inspect leaf undersides for insects each week.',
    ],
    diseases: ['Early Blight', 'Late Blight', 'Leaf Curl'],
  },
  Brinjal: {
    fertilizer: [
      'Mix compost into the pit before transplanting.',
      'Top-dress lightly after the first harvest.',
      'Keep nitrogen moderate to limit pest pressure.',
    ],
    watering: [
      'Water deeply twice a week instead of lightly every day.',
      'Avoid standing water around the roots.',
      'Mulch to keep soil moisture steady.',
    ],
    cultivation: [
      'Prune damaged leaves and shoots.',
      'Inspect undersides of leaves for aphids and whiteflies.',
      'Rotate with a non-solanaceous crop.',
    ],
    diseases: ['Bacterial Wilt', 'Leaf Curl', 'Phomopsis Blight'],
  },
  Maize: {
    fertilizer: [
      'Apply nitrogen in split doses at knee-high and tasselling.',
      'Add compost before sowing.',
      'Do not leave fertilizer on the leaf surface.',
    ],
    watering: [
      'Water at tasselling and grain filling, the driest stages.',
      'Avoid waterlogging at the seedling stage.',
      'Check soil moisture 5 cm below the surface.',
    ],
    cultivation: [
      'Thin plants so cobs develop well.',
      'Check the whorl for fall armyworm early in the morning.',
      'Keep the field free of weeds in the first month.',
    ],
    diseases: ['Fall Armyworm Damage', 'Leaf Blight', 'Common Rust'],
  },
  Jute: {
    fertilizer: [
      'Add compost before sowing.',
      'Apply a light nitrogen dose after thinning.',
      'Avoid heavy fertilizer on dry soil.',
    ],
    watering: [
      'Keep the field moist in the first month.',
      'Drain water if the field floods.',
      'Reduce watering as the crop matures.',
    ],
    cultivation: [
      'Thin seedlings 15–20 days after sowing.',
      'Harvest at the early pod stage for fibre quality.',
      'Ret jute in clean, slow-moving water.',
    ],
    diseases: ['Stem Rot', 'Anthracnose', 'Root Rot'],
  },
}

export const stagesLabel = stages

export function initials(name, email) {
  const source = (name || email || 'F').trim()
  return source.charAt(0).toUpperCase() || 'F'
}

export function formatDate(value, withYear = true) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString(undefined, { day: '2-digit', month: 'short', ...(withYear ? { year: 'numeric' } : {}) })
}

export function formatUploaded(value, todayLabel = 'Uploaded today') {
  if (!value) return todayLabel
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return todayLabel
  const time = date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  const sameDay = date.toDateString() === new Date().toDateString()
  return sameDay ? `${todayLabel}, ${time}` : `${formatDate(value)}, ${time}`
}

export function formatDateTime(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleString(undefined, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function buildLocalAdvice({ crop, stage, region, language, hasPhoto }) {
  const location = region || 'your area'
  const hasContext = Boolean(crop && crop !== 'not specified' && stage && stage !== 'not specified')
  if (language === 'Bangla') {
    const intro = hasContext ? `${crop}-এর ${stage} পর্যায়ে` : 'আপনার ফসলের বর্তমান অবস্থায়'
    return `${intro}, প্রথমে পাতা, কান্ড ও মাটির রকম পর্যবেক্ষণ করুন।\n\nসম্ভাব্য কারণ: আলোচনায় দেওয়া লক্ষণ অনুযায়ী পানি-পুষ্টি জনিত চাপ, রোগ বা পোকা থাকতে পারে।\n\nযা করবেন:\n• অতিরিক্ত পানি এবং পানি নিষ্কাশনের সমস্যা পরীক্ষা করুন।\n• পাতা-পোকা, ময়লা দাগ এবং মাটি শুকনো/অতি ভেজা কিনা দেখুন।\n• একটি দাগ বা আক্রান্ত অংশকে সুস্থ অংশ থেকে আলাদা রেখে উপসর্গের পরিবর্তন পর্যবেক্ষণ করুন।\n• সন্দেহজনক রাসায়নিক না দিয়ে পর্যবেক্ষণ, পরিচ্ছন্নতা এবং স্থানীয় সারের পরামর্শ অনুসরণ করুন।\n\n${hasPhoto ? 'আপলোড করা ছবির দৃশ্যমান অংশের ভিত্তিতে: ফোকাস করা পাতা-পড়া ছবি থাকলে আলাদা ছত্রাক বা পোকার লক্ষণ শনাক্ত করা সহজ হবে। ' : ''}${location}-এর স্থানীয় কৃষি কর্মকর্তা বা কৃষি সম্প্রসারণ অফিসারের সহায়তা নিন, বিশেষ করে দ্রুত ছড়িয়ে পড়া বা পোকা/রোগের উচ্চ ঝুঁকি থাকলে।`
  }
  const intro = hasContext ? `For ${crop} at the ${stage.toLowerCase()} stage` : 'For a general farming question'
  return `${intro}, start with observation of the leaves, stems, soil moisture and spread of the symptoms.\n\nLikely concern: the description could indicate water stress, nutrient imbalance, a pest or a disease. It is not possible to confirm a diagnosis without a clear photo or field inspection.\n\nSafe next steps:\n• Check drainage and avoid overwatering or watering during the hottest part of the day.\n• Inspect leaf undersides and stems for insects, webbing or irregular spots.\n• Compare healthy and affected plants, and record changes over 2–3 days.\n• Improve airflow, remove seriously damaged plant material, and avoid unapproved chemical treatments.\n\n${hasPhoto ? 'For the uploaded photo, use a second sharp, close image in natural light if the symptoms are not clearly visible. ' : ''}For location-specific guidance in ${location}, consult a local agricultural extension officer, especially if symptoms spread quickly or could affect a large area.`
}

export async function askAdvisor(payload) {
  try {
    const token = getAuthToken()
    const headers = { 'Content-Type': 'application/json' }
    if (token) headers.Authorization = `Bearer ${token}`
    const response = await fetch(`${apiBaseUrl()}/api/chat`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        message: payload.question,
        crop: payload.crop,
        stage: payload.stage,
        region: payload.region,
        language: payload.language,
      }),
    })
    if (response.ok) {
      const data = await response.json()
      if (data?.reply || data?.answer) return data.reply || data.answer
    }
  } catch {
    // The AI server is optional; fall back to local guidance.
  }
  return buildLocalAdvice({
    crop: payload.crop,
    stage: payload.stage,
    region: payload.region,
    language: payload.language,
    hasPhoto: Boolean(payload.hasPhoto),
  })
}

export async function checkAiHealth() {
  try {
    const response = await fetch(`${apiBaseUrl()}/api/health`)
    if (!response.ok) return false
    const data = await response.json()
    return Boolean(data?.configured)
  } catch {
    return false
  }
}

export async function fetchSupportedCrops(lang = 'en') {
  const data = await apiRequest(`/api/crops?lang=${encodeURIComponent(lang)}`)
  return data.crops || []
}

export async function fetchCropGuidance(cropId, lang = 'en') {
  return apiRequest(`/api/crops/${encodeURIComponent(cropId)}/guidance?lang=${encodeURIComponent(lang)}`)
}

function base64ToBlob(base64Data, mimeType) {
  const binary = atob(base64Data)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new Blob([bytes], { type: mimeType || 'image/jpeg' })
}

export async function analyzeLeaf({ crop, cropId, image, language }) {
  const formData = new FormData()
  if (cropId !== undefined && cropId !== null) formData.append('crop_id', String(cropId))
  if (crop) formData.append('crop', crop)
  formData.append('language', language === 'Bangla' ? 'bn' : 'en')
  if (image?.data) {
    const mimeType = image.mimeType || 'image/jpeg'
    const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg'
    formData.append('image', base64ToBlob(image.data, mimeType), `leaf.${ext}`)
  }

  const data = await apiRequest('/api/diagnoses/analyze', {
    method: 'POST',
    body: formData,
  })
  if (!data?.result) throw new Error('The AI service returned no result.')
  return {
    crop_id: data.crop_id,
    disease_id: data.disease_id ?? null,
    is_healthy: Boolean(data.is_healthy),
    result: String(data.result).slice(0, 80),
    confidence: Math.max(0, Math.min(100, Math.round(Number(data.confidence) || 0))),
    summary: typeof data.summary === 'string' ? data.summary.slice(0, 1000) : '',
    see: Array.isArray(data.see) ? data.see.slice(0, 4).map(String) : [],
    actions: Array.isArray(data.actions) ? data.actions.slice(0, 6).map(String) : [],
  }
}

function loadBitmap(file) {
  if (typeof createImageBitmap === 'function') return createImageBitmap(file)
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('Could not read that image.'))
    image.src = URL.createObjectURL(file)
  })
}

export async function prepareImage(file) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Choose a JPG, PNG or WebP photo.')
  if (file.size > 5 * 1024 * 1024) throw new Error('Choose a photo smaller than 5 MB.')
  const bitmap = await loadBitmap(file)
  const width = bitmap.width || bitmap.naturalWidth
  const height = bitmap.height || bitmap.naturalHeight
  const scale = Math.min(1, 1280 / Math.max(width, height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * scale))
  canvas.height = Math.max(1, Math.round(height * scale))
  const context = canvas.getContext('2d')
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  const preview = canvas.toDataURL('image/jpeg', 0.85)

  const thumbScale = Math.min(1, 120 / Math.max(canvas.width, canvas.height))
  const thumbCanvas = document.createElement('canvas')
  thumbCanvas.width = Math.max(48, Math.round(canvas.width * thumbScale))
  thumbCanvas.height = Math.max(48, Math.round(canvas.height * thumbScale))
  thumbCanvas.getContext('2d').drawImage(canvas, 0, 0, thumbCanvas.width, thumbCanvas.height)
  const thumb = thumbCanvas.toDataURL('image/jpeg', 0.7)

  if (bitmap.close) bitmap.close()
  return {
    preview,
    thumb,
    mimeType: 'image/jpeg',
    data: preview.split(',')[1],
  }
}
