import { aiConfigured, requestAdvice, requiredText, validateImage } from '../backend/ai.js'

function readBody(request) {
  if (!request.body) return {}
  if (typeof request.body === 'string') {
    try {
      return JSON.parse(request.body)
    } catch {
      throw Object.assign(new Error('Send a valid JSON request.'), { status: 400 })
    }
  }
  return request.body
}

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')
  if (request.method !== 'POST') {
    response.status(405).json({ error: 'Method not allowed.' })
    return
  }
  if (!aiConfigured()) {
    response.status(503).json({ error: 'The agriculture AI is not configured. Add GEMINI_API_KEY or OPENROUTER_API_KEY to the Vercel environment variables.' })
    return
  }

  try {
    const body = readBody(request)
    const payload = {
      question: requiredText(body.question, 'Question', 3000),
      crop: typeof body.crop === 'string' && body.crop.trim() ? body.crop.trim().slice(0, 80) : 'not specified',
      stage: typeof body.stage === 'string' && body.stage.trim() ? body.stage.trim().slice(0, 80) : 'not specified',
      region: typeof body.region === 'string' ? body.region.trim().slice(0, 120) : '',
      language: body.language === 'Bangla' ? 'Bangla' : 'English',
      image: null,
    }
    if (body.image !== null && body.image !== undefined) payload.image = validateImage(body.image)
    response.status(200).json({ answer: await requestAdvice(payload) })
  } catch (error) {
    response.status(error.status || 502).json({ error: error.message || 'The agriculture advisor is unavailable.' })
  }
}
