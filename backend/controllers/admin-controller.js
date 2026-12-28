import { query } from '../db/index.js'
import { containsDosageInstruction } from '../services/safety-filter.js'
import { formatUser, HttpError, parsePositiveInt, validateBoolean } from '../utils/http-error.js'

const VALID_TIP_TYPES = new Set(['fertilizer', 'watering', 'cultivation', 'prevention', 'care'])
const PUBLIC_SETTING_KEYS = ['site_name', 'tagline', 'primary_color', 'maintenance_mode']

export async function getPublicSettings(_req, res, next) {
  try {
    const { rows } = await query(
      'SELECT key, value FROM site_settings WHERE key IN ($1, $2, $3, $4)',
      PUBLIC_SETTING_KEYS,
    )
    const settings = Object.fromEntries(PUBLIC_SETTING_KEYS.map((key) => [key, '']))
    for (const row of rows) settings[row.key] = row.value
    settings.maintenance_mode = settings.maintenance_mode === 'true'
    res.status(200).json({ settings })
  } catch (error) {
    next(error)
  }
}

export async function adminGetSettings(_req, res, next) {
  try {
    const { rows } = await query(
      'SELECT key, value FROM site_settings WHERE key IN ($1, $2, $3, $4)',
      PUBLIC_SETTING_KEYS,
    )
    const settings = Object.fromEntries(PUBLIC_SETTING_KEYS.map((key) => [key, '']))
    for (const row of rows) settings[row.key] = row.value
    res.status(200).json({ settings })
  } catch (error) {
    next(error)
  }
}

export async function adminUpdateSettings(req, res, next) {
  try {
    const body = req.body || {}
    const siteName = validateShortText(body.site_name, 'Site name', 80)
    const tagline = validateShortText(body.tagline, 'Tagline', 160)
    if (!/^#[0-9a-f]{6}$/i.test(String(body.primary_color || ''))) {
      throw new HttpError(400, 'Primary color must be a 6-digit hex color.')
    }
    if (typeof body.maintenance_mode !== 'boolean') {
      throw new HttpError(400, 'Maintenance mode must be true or false.')
    }

    const values = {
      site_name: siteName,
      tagline,
      primary_color: String(body.primary_color).toLowerCase(),
      maintenance_mode: String(body.maintenance_mode),
    }
    for (const [key, value] of Object.entries(values)) {
      await query(
        `INSERT INTO site_settings (key, value) VALUES ($1, $2)
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`,
        [key, value],
      )
    }
    res.status(200).json({ settings: values })
  } catch (error) {
    next(error)
  }
}

function validateShortText(value, label, maxLength) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new HttpError(400, `${label} is required.`)
  }
  const trimmed = value.trim()
  if (trimmed.length > maxLength) {
    throw new HttpError(400, `${label} must be ${maxLength} characters or fewer.`)
  }
  return trimmed
}

// ---------------------------------------------------------------------------
// Crops Management
// ---------------------------------------------------------------------------
export async function adminListCrops(_req, res, next) {
  try {
    const { rows } = await query('SELECT * FROM crops ORDER BY crop_id ASC')
    res.status(200).json({
      crops: rows.map((r) => ({
        crop_id: Number(r.crop_id),
        name_en: r.name_en,
        name_bn: r.name_bn,
        is_active: Boolean(r.is_active),
        created_at: r.created_at,
      })),
    })
  } catch (error) {
    next(error)
  }
}

export async function adminCreateCrop(req, res, next) {
  try {
    const body = req.body || {}
    const nameEn = validateShortText(body.name_en, 'English crop name', 80)
    const nameBn = validateShortText(body.name_bn ?? body.name_en, 'Bangla crop name', 80)
    const isActive = body.is_active !== undefined ? validateBoolean(body.is_active, 'is_active') : true

    const { rows } = await query(
      `INSERT INTO crops (name_en, name_bn, is_active)
       VALUES ($1, $2, $3)
       RETURNING *`,
      [nameEn, nameBn, isActive],
    )
    const r = rows[0]
    res.status(201).json({
      crop: {
        crop_id: Number(r.crop_id),
        name_en: r.name_en,
        name_bn: r.name_bn,
        is_active: Boolean(r.is_active),
        created_at: r.created_at,
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function adminUpdateCrop(req, res, next) {
  try {
    const cropId = parsePositiveInt(req.params.id, 'Crop ID')
    const existingRes = await query('SELECT * FROM crops WHERE crop_id = $1', [cropId])
    const existing = existingRes.rows[0]
    if (!existing) throw new HttpError(404, 'Crop not found.')

    const body = req.body || {}
    const nameEn = body.name_en !== undefined ? validateShortText(body.name_en, 'English crop name', 80) : existing.name_en
    const nameBn = body.name_bn !== undefined ? validateShortText(body.name_bn, 'Bangla crop name', 80) : existing.name_bn
    const isActive = body.is_active !== undefined ? validateBoolean(body.is_active, 'is_active') : Boolean(existing.is_active)

    const { rows } = await query(
      `UPDATE crops
       SET name_en = $1, name_bn = $2, is_active = $3
       WHERE crop_id = $4
       RETURNING *`,
      [nameEn, nameBn, isActive, cropId],
    )
    const r = rows[0]
    res.status(200).json({
      crop: {
        crop_id: Number(r.crop_id),
        name_en: r.name_en,
        name_bn: r.name_bn,
        is_active: Boolean(r.is_active),
        created_at: r.created_at,
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function adminDeleteCrop(req, res, next) {
  try {
    const cropId = parsePositiveInt(req.params.id, 'Crop ID')
    const { rows } = await query('DELETE FROM crops WHERE crop_id = $1 RETURNING crop_id', [cropId])
    if (!rows[0]) throw new HttpError(404, 'Crop not found.')
    res.status(200).json({ ok: true, crop_id: Number(rows[0].crop_id) })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// Diseases Management
// ---------------------------------------------------------------------------
export async function adminListDiseases(req, res, next) {
  try {
    const params = []
    let where = ''
    if (req.query.crop_id) {
      params.push(parsePositiveInt(req.query.crop_id, 'Crop ID'))
      where = 'WHERE d.crop_id = $1'
    }
    const { rows } = await query(
      `SELECT d.*, c.name_en AS crop_name_en, c.name_bn AS crop_name_bn
       FROM diseases d
       JOIN crops c ON c.crop_id = d.crop_id
       ${where}
       ORDER BY d.disease_id ASC`,
      params,
    )
    res.status(200).json({
      diseases: rows.map((r) => ({
        disease_id: Number(r.disease_id),
        crop_id: Number(r.crop_id),
        crop_name_en: r.crop_name_en,
        crop_name_bn: r.crop_name_bn,
        name_en: r.name_en,
        name_bn: r.name_bn,
        symptoms_en: r.symptoms_en,
        symptoms_bn: r.symptoms_bn,
        is_active: Boolean(r.is_active),
      })),
    })
  } catch (error) {
    next(error)
  }
}

export async function adminCreateDisease(req, res, next) {
  try {
    const body = req.body || {}
    const cropId = parsePositiveInt(body.crop_id, 'Crop ID')
    const nameEn = validateShortText(body.name_en, 'English disease name', 120)
    const nameBn = validateShortText(body.name_bn ?? body.name_en, 'Bangla disease name', 120)
    const symptomsEn = typeof body.symptoms_en === 'string' ? body.symptoms_en.trim() : ''
    const symptomsBn = typeof body.symptoms_bn === 'string' ? body.symptoms_bn.trim() : ''
    const isActive = body.is_active !== undefined ? validateBoolean(body.is_active, 'is_active') : true

    const cropExists = await query('SELECT crop_id FROM crops WHERE crop_id = $1', [cropId])
    if (!cropExists.rows[0]) throw new HttpError(404, 'Crop not found.')

    const { rows } = await query(
      `INSERT INTO diseases (crop_id, name_en, name_bn, symptoms_en, symptoms_bn, is_active)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [cropId, nameEn, nameBn, symptomsEn, symptomsBn, isActive],
    )
    const r = rows[0]
    res.status(201).json({
      disease: {
        disease_id: Number(r.disease_id),
        crop_id: Number(r.crop_id),
        name_en: r.name_en,
        name_bn: r.name_bn,
        symptoms_en: r.symptoms_en,
        symptoms_bn: r.symptoms_bn,
        is_active: Boolean(r.is_active),
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function adminUpdateDisease(req, res, next) {
  try {
    const diseaseId = parsePositiveInt(req.params.id, 'Disease ID')
    const existingRes = await query('SELECT * FROM diseases WHERE disease_id = $1', [diseaseId])
    const existing = existingRes.rows[0]
    if (!existing) throw new HttpError(404, 'Disease not found.')

    const body = req.body || {}
    const cropId = body.crop_id !== undefined ? parsePositiveInt(body.crop_id, 'Crop ID') : Number(existing.crop_id)
    const cropExists = await query('SELECT crop_id FROM crops WHERE crop_id = $1', [cropId])
    if (!cropExists.rows[0]) throw new HttpError(404, 'Crop not found.')

    const nameEn = body.name_en !== undefined ? validateShortText(body.name_en, 'English disease name', 120) : existing.name_en
    const nameBn = body.name_bn !== undefined ? validateShortText(body.name_bn, 'Bangla disease name', 120) : existing.name_bn
    const symptomsEn = body.symptoms_en !== undefined ? String(body.symptoms_en).trim() : existing.symptoms_en
    const symptomsBn = body.symptoms_bn !== undefined ? String(body.symptoms_bn).trim() : existing.symptoms_bn
    const isActive = body.is_active !== undefined ? validateBoolean(body.is_active, 'is_active') : Boolean(existing.is_active)

    const { rows } = await query(
      `UPDATE diseases
       SET crop_id = $1, name_en = $2, name_bn = $3, symptoms_en = $4, symptoms_bn = $5, is_active = $6
       WHERE disease_id = $7
       RETURNING *`,
      [cropId, nameEn, nameBn, symptomsEn, symptomsBn, isActive, diseaseId],
    )
    const r = rows[0]
    res.status(200).json({
      disease: {
        disease_id: Number(r.disease_id),
        crop_id: Number(r.crop_id),
        name_en: r.name_en,
        name_bn: r.name_bn,
        symptoms_en: r.symptoms_en,
        symptoms_bn: r.symptoms_bn,
        is_active: Boolean(r.is_active),
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function adminDeleteDisease(req, res, next) {
  try {
    const diseaseId = parsePositiveInt(req.params.id, 'Disease ID')
    const { rows } = await query('DELETE FROM diseases WHERE disease_id = $1 RETURNING disease_id', [diseaseId])
    if (!rows[0]) throw new HttpError(404, 'Disease not found.')
    res.status(200).json({ ok: true, disease_id: Number(rows[0].disease_id) })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// Care Tips Management
// ---------------------------------------------------------------------------
export async function adminListCareTips(req, res, next) {
  try {
    const filters = []
    const params = []
    if (req.query.crop_id) {
      params.push(parsePositiveInt(req.query.crop_id, 'Crop ID'))
      filters.push(`t.crop_id = $${params.length}`)
    }
    if (req.query.disease_id) {
      params.push(parsePositiveInt(req.query.disease_id, 'Disease ID'))
      filters.push(`t.disease_id = $${params.length}`)
    }
    if (req.query.tip_type) {
      const tipType = String(req.query.tip_type).trim().toLowerCase()
      if (!VALID_TIP_TYPES.has(tipType)) throw new HttpError(400, 'Invalid tip_type.')
      params.push(tipType)
      filters.push(`t.tip_type = $${params.length}`)
    }
    const whereClause = filters.length ? `WHERE ${filters.join(' AND ')}` : ''
    const { rows } = await query(
      `SELECT t.*, c.name_en AS crop_name_en, d.name_en AS disease_name_en
       FROM care_tips t
       JOIN crops c ON c.crop_id = t.crop_id
       LEFT JOIN diseases d ON d.disease_id = t.disease_id
       ${whereClause}
       ORDER BY t.tip_id ASC`,
      params,
    )
    res.status(200).json({
      care_tips: rows.map((r) => ({
        tip_id: Number(r.tip_id),
        crop_id: Number(r.crop_id),
        crop_name_en: r.crop_name_en,
        disease_id: r.disease_id === null ? null : Number(r.disease_id),
        disease_name_en: r.disease_name_en ?? null,
        tip_type: r.tip_type,
        content_en: r.content_en,
        content_bn: r.content_bn,
      })),
    })
  } catch (error) {
    next(error)
  }
}

export async function adminCreateCareTip(req, res, next) {
  try {
    const body = req.body || {}
    const cropId = parsePositiveInt(body.crop_id, 'Crop ID')
    const diseaseId = body.disease_id !== undefined && body.disease_id !== null && body.disease_id !== ''
      ? parsePositiveInt(body.disease_id, 'Disease ID')
      : null
    const tipType = typeof body.tip_type === 'string' ? body.tip_type.trim().toLowerCase() : ''
    if (!VALID_TIP_TYPES.has(tipType)) {
      throw new HttpError(400, 'tip_type must be fertilizer, watering, cultivation, prevention, or care.')
    }
    const contentEn = validateShortText(body.content_en, 'English tip content', 2000)
    const contentBn = validateShortText(body.content_bn ?? body.content_en, 'Bangla tip content', 2000)

    if (containsDosageInstruction(contentEn) || containsDosageInstruction(contentBn)) {
      throw new HttpError(400, 'Chemical or pesticide dosages are not permitted in care tips (FR-16).')
    }

    const cropExists = await query('SELECT crop_id FROM crops WHERE crop_id = $1', [cropId])
    if (!cropExists.rows[0]) throw new HttpError(404, 'Crop not found.')

    if (diseaseId !== null) {
      const dRes = await query('SELECT disease_id FROM diseases WHERE disease_id = $1 AND crop_id = $2', [diseaseId, cropId])
      if (!dRes.rows[0]) throw new HttpError(400, 'Disease does not exist for this crop.')
    }

    const { rows } = await query(
      `INSERT INTO care_tips (crop_id, disease_id, tip_type, content_en, content_bn)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [cropId, diseaseId, tipType, contentEn, contentBn],
    )
    const r = rows[0]
    res.status(201).json({
      care_tip: {
        tip_id: Number(r.tip_id),
        crop_id: Number(r.crop_id),
        disease_id: r.disease_id === null ? null : Number(r.disease_id),
        tip_type: r.tip_type,
        content_en: r.content_en,
        content_bn: r.content_bn,
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function adminUpdateCareTip(req, res, next) {
  try {
    const tipId = parsePositiveInt(req.params.id, 'Care tip ID')
    const existingRes = await query('SELECT * FROM care_tips WHERE tip_id = $1', [tipId])
    const existing = existingRes.rows[0]
    if (!existing) throw new HttpError(404, 'Care tip not found.')

    const body = req.body || {}
    const cropId = body.crop_id !== undefined ? parsePositiveInt(body.crop_id, 'Crop ID') : Number(existing.crop_id)
    const diseaseId = body.disease_id !== undefined
      ? (body.disease_id === null || body.disease_id === '' ? null : parsePositiveInt(body.disease_id, 'Disease ID'))
      : (existing.disease_id === null ? null : Number(existing.disease_id))

    const tipType = body.tip_type !== undefined ? String(body.tip_type).trim().toLowerCase() : existing.tip_type
    if (!VALID_TIP_TYPES.has(tipType)) {
      throw new HttpError(400, 'tip_type must be fertilizer, watering, cultivation, prevention, or care.')
    }

    const contentEn = body.content_en !== undefined ? validateShortText(body.content_en, 'English tip content', 2000) : existing.content_en
    const contentBn = body.content_bn !== undefined ? validateShortText(body.content_bn, 'Bangla tip content', 2000) : existing.content_bn

    if (containsDosageInstruction(contentEn) || containsDosageInstruction(contentBn)) {
      throw new HttpError(400, 'Chemical or pesticide dosages are not permitted in care tips (FR-16).')
    }

    const cropExists = await query('SELECT crop_id FROM crops WHERE crop_id = $1', [cropId])
    if (!cropExists.rows[0]) throw new HttpError(404, 'Crop not found.')

    if (diseaseId !== null) {
      const dRes = await query('SELECT disease_id FROM diseases WHERE disease_id = $1 AND crop_id = $2', [diseaseId, cropId])
      if (!dRes.rows[0]) throw new HttpError(400, 'Disease does not exist for this crop.')
    }

    const { rows } = await query(
      `UPDATE care_tips
       SET crop_id = $1, disease_id = $2, tip_type = $3, content_en = $4, content_bn = $5
       WHERE tip_id = $6
       RETURNING *`,
      [cropId, diseaseId, tipType, contentEn, contentBn, tipId],
    )
    const r = rows[0]
    res.status(200).json({
      care_tip: {
        tip_id: Number(r.tip_id),
        crop_id: Number(r.crop_id),
        disease_id: r.disease_id === null ? null : Number(r.disease_id),
        tip_type: r.tip_type,
        content_en: r.content_en,
        content_bn: r.content_bn,
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function adminDeleteCareTip(req, res, next) {
  try {
    const tipId = parsePositiveInt(req.params.id, 'Care tip ID')
    const { rows } = await query('DELETE FROM care_tips WHERE tip_id = $1 RETURNING tip_id', [tipId])
    if (!rows[0]) throw new HttpError(404, 'Care tip not found.')
    res.status(200).json({ ok: true, tip_id: Number(rows[0].tip_id) })
  } catch (error) {
    next(error)
  }
}

// ---------------------------------------------------------------------------
// User Management & Usage Stats (FR-29, FR-30, NFR-07)
// ---------------------------------------------------------------------------
export async function adminListUsers(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50))
    const offset = (page - 1) * limit
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : ''

    const params = []
    let whereClause = ''
    if (search) {
      params.push(`%${search.toLowerCase()}%`)
      whereClause = 'WHERE lower(name) LIKE $1 OR lower(email) LIKE $1'
    }

    const countRes = await query(`SELECT COUNT(*) AS total FROM users ${whereClause}`, params)
    const total = Number(countRes.rows[0]?.total || 0)

    const listParams = [...params, limit, offset]
    const { rows } = await query(
      `SELECT user_id, name, email, role, preferred_language, is_active, created_at
       FROM users
       ${whereClause}
       ORDER BY created_at DESC, user_id DESC
       LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams,
    )

    res.status(200).json({
      users: rows.map(formatUser),
      pagination: {
        page,
        limit,
        total,
        total_pages: Math.max(1, Math.ceil(total / limit)),
      },
    })
  } catch (error) {
    next(error)
  }
}

export async function adminUpdateUserStatus(req, res, next) {
  try {
    const userId = parsePositiveInt(req.params.id, 'User ID')
    const isActive = validateBoolean(req.body?.is_active, 'is_active')

    if (userId === req.user.user_id && !isActive) {
      throw new HttpError(400, 'Administrators cannot deactivate their own active account.')
    }

    const { rows } = await query(
      `UPDATE users
       SET is_active = $1
       WHERE user_id = $2
       RETURNING user_id, name, email, role, preferred_language, is_active, created_at`,
      [isActive, userId],
    )
    if (!rows[0]) throw new HttpError(404, 'User not found.')

    res.status(200).json({ user: formatUser(rows[0]) })
  } catch (error) {
    next(error)
  }
}

function startOfWeek(offsetWeeks = 0) {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  const day = (date.getDay() + 6) % 7
  date.setDate(date.getDate() - day - offsetWeeks * 7)
  return date
}

export async function adminGetStats(_req, res, next) {
  try {
    const weekStart = startOfWeek(0).toISOString()
    const eightWeeksAgo = startOfWeek(7).toISOString()

    const [usersRes, activeUsersRes, diagnosesRes, logsTotalRes, logsWeekRes, aiErrorsWeekRes, logsRecentRes, cropCountsRes] = await Promise.all([
      query('SELECT COUNT(*) AS count FROM users'),
      query('SELECT COUNT(*) AS count FROM users WHERE is_active = $1', [true]),
      query('SELECT COUNT(*) AS count FROM diagnoses'),
      query('SELECT COUNT(*) AS count FROM analysis_logs'),
      query('SELECT COUNT(*) AS count FROM analysis_logs WHERE created_at >= $1', [weekStart]),
      query("SELECT COUNT(*) AS count FROM analysis_logs WHERE status = 'ai_error' AND created_at >= $1", [weekStart]),
      query('SELECT created_at FROM analysis_logs WHERE created_at >= $1', [eightWeeksAgo]),
      query(
        `SELECT c.name_en AS crop, COUNT(*) AS count
         FROM analysis_logs l
         JOIN crops c ON c.crop_id = l.crop_id
         GROUP BY c.crop_id, c.name_en
         ORDER BY count DESC
         LIMIT 5`,
      ),
    ])

    const weeks = []
    for (let index = 7; index >= 0; index -= 1) {
      const start = startOfWeek(index)
      const end = new Date(start)
      end.setDate(end.getDate() + 7)
      const count = logsRecentRes.rows.filter((row) => {
        const created = new Date(row.created_at)
        return created >= start && created < end
      }).length
      weeks.push({ label: `W${8 - index}`, count })
    }

    const maxCrop = Number(cropCountsRes.rows[0]?.count || 1)
    const topCrops = cropCountsRes.rows.map((row) => ({
      crop: row.crop,
      count: Number(row.count),
      percent: Math.round((Number(row.count) / maxCrop) * 100),
    }))

    res.status(200).json({
      total_users: Number(usersRes.rows[0]?.count || 0),
      active_users: Number(activeUsersRes.rows[0]?.count || 0),
      total_diagnoses: Number(diagnosesRes.rows[0]?.count || 0),
      total_analyses: Number(logsTotalRes.rows[0]?.count || 0),
      analyses_this_week: Number(logsWeekRes.rows[0]?.count || 0),
      ai_errors_this_week: Number(aiErrorsWeekRes.rows[0]?.count || 0),
      weekly_analyses: weeks,
      top_crops: topCrops,
    })
  } catch (error) {
    next(error)
  }
}
