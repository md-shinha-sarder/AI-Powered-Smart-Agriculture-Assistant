export class HttpError extends Error {
  constructor(status, message, details = undefined) {
    super(message)
    this.name = 'HttpError'
    this.status = status
    if (details !== undefined) this.details = details
  }
}

export function parsePositiveInt(value, label = 'ID') {
  const num = Number(value)
  if (!Number.isInteger(num) || num <= 0) {
    throw new HttpError(400, `${label} must be a positive integer.`)
  }
  return num
}

export function normalizeLanguage(value, fallback = null) {
  if (value === undefined || value === null || value === '') {
    if (fallback !== null) return fallback
    throw new HttpError(400, "Preferred language must be 'en' or 'bn'.")
  }
  const raw = String(value).trim().toLowerCase()
  if (raw === 'en' || raw === 'english') return 'en'
  if (raw === 'bn' || raw === 'bangla' || raw === 'bengali') return 'bn'
  throw new HttpError(400, "Preferred language must be 'en' or 'bn'.")
}

export function displayLanguage(code) {
  return code === 'bn' ? 'Bangla' : 'English'
}

export function validateName(value, label = 'Name') {
  if (typeof value !== 'string') {
    throw new HttpError(400, `${label} is required.`)
  }
  const trimmed = value.trim()
  if (trimmed.length < 2) {
    throw new HttpError(400, `${label} must be at least 2 characters.`)
  }
  if (trimmed.length > 100) {
    throw new HttpError(400, `${label} must be 100 characters or fewer.`)
  }
  return trimmed
}

export function validateEmail(value) {
  if (typeof value !== 'string') {
    throw new HttpError(400, 'Email is required.')
  }
  const trimmed = value.trim().toLowerCase()
  if (!trimmed || trimmed.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    throw new HttpError(400, 'Enter a valid email address.')
  }
  return trimmed
}

export function validatePassword(value) {
  if (typeof value !== 'string' || value.length < 8) {
    throw new HttpError(400, 'Password must be at least 8 characters.')
  }
  if (Buffer.byteLength(value, 'utf8') > 72) {
    throw new HttpError(400, 'Password must be 72 bytes or fewer.')
  }
  return value
}

export function validateBoolean(value, label = 'Value') {
  if (typeof value === 'boolean') return value
  if (value === 1 || value === 'true') return true
  if (value === 0 || value === 'false') return false
  throw new HttpError(400, `${label} must be a boolean.`)
}

export function formatUser(row) {
  return {
    user_id: Number(row.user_id),
    id: Number(row.user_id),
    name: row.name,
    email: row.email,
    role: row.role,
    preferred_language: row.preferred_language,
    language: displayLanguage(row.preferred_language),
    is_active: Boolean(row.is_active),
    created_at: row.created_at,
  }
}
