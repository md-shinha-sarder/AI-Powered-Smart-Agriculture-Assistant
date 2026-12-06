import { loadEnvironment } from '../backend/ai.js'
import { createApp } from '../backend/app.js'
import { initDb } from '../backend/db/index.js'

loadEnvironment()

const app = createApp()
let initPromise = null

function ensureDbReady() {
  if (!initPromise) {
    initPromise = initDb().catch((error) => {
      initPromise = null
      throw error
    })
  }
  return initPromise
}

/**
 * Normalize Vercel rewritten `/api/index?__path=...` URLs back to `/api/...`
 * while preserving original `/api/...` URLs untouched.
 */
export function normalizeVercelRequestUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return rawUrl
  const parsed = new URL(rawUrl, 'http://localhost')
  if ((parsed.pathname === '/api/index' || parsed.pathname === '/api') && parsed.searchParams.has('__path')) {
    const subPath = parsed.searchParams.get('__path') || ''
    parsed.searchParams.delete('__path')
    const cleanSub = subPath.replace(/^\/+/, '')
    const queryString = parsed.searchParams.toString()
    return `/api${cleanSub ? `/${cleanSub}` : ''}${queryString ? `?${queryString}` : ''}`
  }
  return rawUrl
}

export default async function handler(req, res) {
  try {
    req.url = normalizeVercelRequestUrl(req.url)
    await ensureDbReady()
    return app(req, res)
  } catch (error) {
    console.error('[vercel-handler]', error)
    res.statusCode = 503
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify({ error: 'Database initialization failed. Check DATABASE_URL and environment variables.' }))
  }
}
