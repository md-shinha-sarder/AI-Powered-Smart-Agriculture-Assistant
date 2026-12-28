import crypto from 'node:crypto'
import jwt from 'jsonwebtoken'
import { HttpError } from '../utils/http-error.js'

const DEV_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex')
let warnedMissingSecret = false

// Stores revoked JWT IDs until their natural expiration time (FR-04 immediate logout)
const revokedTokens = new Map()

function pruneRevokedTokens() {
  const now = Date.now()
  for (const [jti, expiresAtMs] of revokedTokens.entries()) {
    if (expiresAtMs <= now) revokedTokens.delete(jti)
  }
}

export function getJwtSecret() {
  const configured = process.env.JWT_SECRET?.trim() || process.env.SUPABASE_JWT_SECRET?.trim()
  if (configured) return configured
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable must be set in production.')
  }
  if (!warnedMissingSecret) {
    warnedMissingSecret = true
    console.warn('[auth] JWT_SECRET is not set; using an ephemeral development secret for this process.')
  }
  return DEV_FALLBACK_SECRET
}

export function signAuthToken(user) {
  const expiresIn = process.env.JWT_EXPIRES_IN || '7d'
  const jti = crypto.randomUUID()
  const payload = {
    sub: String(user.user_id),
    name: user.name,
    email: user.email,
    role: user.role,
    admin: user.role === 'admin',
    jti,
  }
  const token = jwt.sign(payload, getJwtSecret(), {
    algorithm: 'HS256',
    expiresIn,
  })
  return { token, expiresIn }
}

export function verifyAuthToken(token) {
  if (!token || typeof token !== 'string') {
    throw new HttpError(401, 'Authentication token is required.')
  }
  let decoded
  try {
    decoded = jwt.verify(token, getJwtSecret(), { algorithms: ['HS256'] })
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new HttpError(401, 'Session expired. Please log in again.')
    }
    throw new HttpError(401, 'Invalid authentication token.')
  }

  pruneRevokedTokens()
  if (decoded.jti && revokedTokens.has(decoded.jti)) {
    throw new HttpError(401, 'Session has been logged out. Please log in again.')
  }
  return decoded
}

export function revokeAuthToken(decoded) {
  pruneRevokedTokens()
  if (!decoded?.jti) return
  const expMs = decoded.exp ? decoded.exp * 1000 : Date.now() + 7 * 24 * 60 * 60 * 1000
  revokedTokens.set(decoded.jti, expMs)
}
