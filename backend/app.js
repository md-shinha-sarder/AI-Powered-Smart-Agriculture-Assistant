import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { aiConfigured, aiProvider } from './ai.js'
import { login, logout, register } from './controllers/auth-controller.js'
import { handleChat } from './controllers/chat-controller.js'
import { analyzeDiagnosis } from './controllers/diagnoses-controller.js'
import { getProfile, updateProfile } from './controllers/users-controller.js'
import { getPublicSettings } from './controllers/admin-controller.js'
import { getDbInfo, query } from './db/index.js'
import { optionalAuth, requireAuth } from './middleware/auth.js'
import { errorHandler, notFoundHandler } from './middleware/error-handler.js'
import adminRouter from './routes/admin.js'
import authRouter from './routes/auth.js'
import chatRouter from './routes/chat.js'
import cropsRouter from './routes/crops.js'
import diagnosesRouter from './routes/diagnoses.js'
import usersRouter from './routes/users.js'
import { uploadsRoot } from './services/storage-service.js'

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)))
const distDirectory = resolve(projectRoot, 'dist')

export function createApp() {
  const app = express()
  app.disable('x-powered-by')

  // Security headers and CORS for separated frontend/backend deployments
  app.use((req, res, next) => {
    const allowedOrigin = process.env.CORS_ORIGIN || process.env.PUBLIC_APP_URL || '*'
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin)
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('X-Frame-Options', 'DENY')
    if (req.path.startsWith('/api/')) {
      res.setHeader('Cache-Control', 'no-store')
    }
    if (req.method === 'OPTIONS') {
      res.status(204).end()
      return
    }
    next()
  })

  app.use(express.json({ limit: '5mb' }))

  app.get('/api', (_req, res) => {
    res.status(200).json({
      ok: true,
      service: 'Smart Agri Assistant API',
      health: '/api/health',
    })
  })

  app.get('/api/settings', getPublicSettings)

  app.get('/api/health', async (_req, res, next) => {
    try {
      await query('SELECT 1 AS ok')
      res.status(200).json({
        ok: true,
        configured: aiConfigured(),
        provider: aiProvider() ?? 'none',
        jwtConfigured: Boolean(process.env.JWT_SECRET?.trim() || process.env.SUPABASE_JWT_SECRET?.trim()),
        database: getDbInfo(),
      })
    } catch (error) {
      next(error)
    }
  })

  // Primary REST API routes (System Design Section 6)
  app.use('/api/auth', authRouter)
  app.use('/api/users', usersRouter)
  app.use('/api/crops', cropsRouter)
  app.use('/api/diagnoses', diagnosesRouter)
  app.use('/api/chat', chatRouter)
  app.use('/api/admin', adminRouter)

  // Convenience aliases matching flat endpoint paths
  app.post('/api/register', register)
  app.post('/api/login', login)
  app.post('/api/logout', requireAuth, logout)
  app.get('/api/profile', requireAuth, getProfile)
  app.put('/api/profile', requireAuth, updateProfile)

  // Backward-compatible AI endpoints
  app.post('/api/advice', optionalAuth, handleChat)
  app.post('/api/analyze', optionalAuth, analyzeDiagnosis)

  // Serve stored diagnosis images safely
  app.use('/uploads', express.static(uploadsRoot))

  // Unknown API endpoints -> structured JSON 404
  app.use('/api', notFoundHandler)

  // Production frontend static files + SPA fallback
  if (existsSync(distDirectory)) {
    app.use(express.static(distDirectory))
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(resolve(distDirectory, 'index.html'))
    })
  } else {
    app.get('/{*splat}', (_req, res) => {
      res.status(404).json({ error: 'Production app is not built yet. Run npm run build first.' })
    })
  }

  app.use((_req, res) => {
    res.status(405).json({ error: 'Method not allowed.' })
  })

  app.use(errorHandler)
  return app
}
