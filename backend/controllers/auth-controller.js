import bcrypt from 'bcrypt'
import { query } from '../db/index.js'
import { revokeAuthToken, signAuthToken } from '../services/jwt-service.js'
import {
  formatUser,
  HttpError,
  normalizeLanguage,
  validateEmail,
  validateName,
  validatePassword,
} from '../utils/http-error.js'

const BCRYPT_ROUNDS = 10

export async function register(req, res, next) {
  try {
    const body = req.body || {}
    const name = validateName(body.name ?? body.fullName ?? body.full_name, 'Name')
    const email = validateEmail(body.email)
    const password = validatePassword(body.password)
    const preferredLanguage = normalizeLanguage(body.preferred_language ?? body.language, 'en')

    const existing = await query('SELECT user_id FROM users WHERE lower(email) = lower($1)', [email])
    if (existing.rows.length > 0) {
      throw new HttpError(409, 'An account with this email already exists.')
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS)
    const { rows } = await query(
      `INSERT INTO users (name, email, password_hash, role, preferred_language, is_active)
       VALUES ($1, $2, $3, 'user', $4, true)
       RETURNING user_id, name, email, role, preferred_language, is_active, created_at`,
      [name, email, passwordHash, preferredLanguage],
    )

    const user = formatUser(rows[0])
    const { token, expiresIn } = signAuthToken(user)
    res.status(201).json({ token, expiresIn, user })
  } catch (error) {
    next(error)
  }
}

export async function login(req, res, next) {
  try {
    const body = req.body || {}
    const email = validateEmail(body.email)
    if (typeof body.password !== 'string' || !body.password) {
      throw new HttpError(400, 'Password is required.')
    }

    const { rows } = await query(
      `SELECT user_id, name, email, password_hash, role, preferred_language, is_active, created_at
       FROM users
       WHERE lower(email) = lower($1)`,
      [email],
    )
    const row = rows[0]
    if (!row) {
      throw new HttpError(401, 'Invalid email or password.')
    }

    const passwordMatch = await bcrypt.compare(body.password, row.password_hash)
    if (!passwordMatch) {
      throw new HttpError(401, 'Invalid email or password.')
    }

    if (!row.is_active) {
      throw new HttpError(403, 'This account has been deactivated. Contact an administrator.')
    }

    const user = formatUser(row)
    const { token, expiresIn } = signAuthToken(user)
    res.status(200).json({ token, expiresIn, user })
  } catch (error) {
    next(error)
  }
}

export async function logout(req, res, next) {
  try {
    revokeAuthToken(req.auth)
    res.status(200).json({ ok: true, message: 'Logged out successfully.' })
  } catch (error) {
    next(error)
  }
}
