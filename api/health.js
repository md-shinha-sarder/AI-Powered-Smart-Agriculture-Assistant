import { aiConfigured, aiProvider } from '../backend/ai.js'

export default function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store')
  if (request.method !== 'GET') {
    response.status(405).json({ error: 'Method not allowed.' })
    return
  }
  response.status(200).json({ ok: true, configured: aiConfigured(), provider: aiProvider() ?? 'none' })
}
