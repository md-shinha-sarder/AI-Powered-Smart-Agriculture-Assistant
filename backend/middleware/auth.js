import { query } from '../db/index.js'
import { verifyAuthToken } from '../services/jwt-service.js'
import { formatUser, HttpError, parsePositiveInt } from '../utils/http-error.js'

export function extractBearerToken(req) {
  const header = req.headers.authorization
  if (!header) return null
  const match = /^Bearer\s+(.+)$/i.exec(header.trim())
  if (!match) {
    throw new HttpError(401, 'Authorization header must use Bearer <token> format.')
  }
  return match[1].trim()
}

async function resolveAuthenticatedUser(token) {
  const decoded = verifyAuthToken(token)
  const userId = parsePositiveInt(decoded.sub, 'Token subject')
  const { rows } = await query(
    `SELECT user_id, name, email, role, preferred_language, is_active, created_at
     FROM users
     WHERE user_id = $1`,
    [userId],
  )
  const row = rows[0]
  if (!row) {
    throw new HttpError(401, 'Account no longer exists.')
  }
  if (!row.is_active) {
    throw new HttpError(403, 'This account has been deactivated. Contact an administrator.')
  }
  return { user: formatUser(row), decoded, token }
}

export async function requireAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req)
    if (!token) {
      throw new HttpError(401, 'Authentication required. Provide a valid Bearer JWT.')
    }
    const auth = await resolveAuthenticatedUser(token)
    req.user = auth.user
    req.auth = auth.decoded
    req.token = auth.token
    next()
  } catch (error) {
    next(error)
  }
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req)
    if (!token) {
      req.user = null
      req.auth = null
      req.token = null
      next()
      return
    }
    const auth = await resolveAuthenticatedUser(token)
    req.user = auth.user
    req.auth = auth.decoded
    req.token = auth.token
    next()
  } catch (error) {
    next(error)
  }
}

export function requireAdmin(req, _res, next) {
  if (!req.user) {
    next(new HttpError(401, 'Authentication required.'))
    return
  }
  if (req.user.role !== 'admin') {
    next(new HttpError(403, 'Administrator access is required.'))
    return
  }
  next()
}
