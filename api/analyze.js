import { aiConfigured, analyzeLeaf, requiredText, validateImage } from '../backend/ai.js'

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
    response.status(503).json({ error: 'Leaf analysis is not configured. Add GEMINI_API_KEY or OPENROUTER_API_KEY to the Vercel environment variables.' })
    return
  }

  try {
    const body = readBody(request)
    response.status(200).json(await analyzeLeaf({
      crop: requiredText(body.crop, 'Crop', 80),
      image: validateImage(body.image),
    }))
  } catch (error) {
    response.status(error.status || 502).json({ error: error.message || 'Leaf analysis is unavailable.' })
  }
}
