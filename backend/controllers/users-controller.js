import { query } from '../db/index.js'
import { formatUser, HttpError, normalizeLanguage, validateName } from '../utils/http-error.js'

export async function getProfile(req, res, next) {
  try {
    res.status(200).json({ user: req.user })
  } catch (error) {
    next(error)
  }
}

export async function updateProfile(req, res, next) {
  try {
    const body = req.body || {}
    const hasName = body.name !== undefined || body.fullName !== undefined || body.full_name !== undefined
    const hasLang = body.preferred_language !== undefined || body.language !== undefined

    if (!hasName && !hasLang) {
      throw new HttpError(400, 'Provide name or preferred_language to update.')
    }

    const nextName = hasName
      ? validateName(body.name ?? body.fullName ?? body.full_name, 'Name')
      : req.user.name

    const nextLang = hasLang
      ? normalizeLanguage(body.preferred_language ?? body.language)
      : req.user.preferred_language

    const { rows } = await query(
      `UPDATE users
       SET name = $1, preferred_language = $2
       WHERE user_id = $3
       RETURNING user_id, name, email, role, preferred_language, is_active, created_at`,
      [nextName, nextLang, req.user.user_id],
    )

    if (!rows[0]) {
      throw new HttpError(404, 'User profile not found.')
    }
    res.status(200).json({ user: formatUser(rows[0]) })
  } catch (error) {
    next(error)
  }
}
