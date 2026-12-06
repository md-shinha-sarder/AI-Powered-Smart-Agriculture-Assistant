import { query } from '../db/index.js'
import { HttpError, normalizeLanguage, parsePositiveInt } from '../utils/http-error.js'

function formatCrop(row, lang) {
  return {
    crop_id: Number(row.crop_id),
    name_en: row.name_en,
    name_bn: row.name_bn,
    name: lang === 'bn' ? row.name_bn : row.name_en,
    is_active: Boolean(row.is_active),
    created_at: row.created_at,
  }
}

function formatDisease(row, lang) {
  return {
    disease_id: Number(row.disease_id),
    crop_id: Number(row.crop_id),
    name_en: row.name_en,
    name_bn: row.name_bn,
    name: lang === 'bn' ? row.name_bn : row.name_en,
    symptoms_en: row.symptoms_en,
    symptoms_bn: row.symptoms_bn,
    symptoms: lang === 'bn' ? row.symptoms_bn : row.symptoms_en,
    is_active: Boolean(row.is_active),
  }
}

function formatTip(row, lang) {
  return {
    tip_id: Number(row.tip_id),
    crop_id: Number(row.crop_id),
    disease_id: row.disease_id === null ? null : Number(row.disease_id),
    tip_type: row.tip_type,
    content_en: row.content_en,
    content_bn: row.content_bn,
    content: lang === 'bn' ? row.content_bn : row.content_en,
  }
}

async function resolveActiveCrop(idOrName) {
  const numeric = Number(idOrName)
  if (Number.isInteger(numeric) && numeric > 0) {
    const { rows } = await query('SELECT * FROM crops WHERE crop_id = $1 AND is_active = $2', [numeric, true])
    if (!rows[0]) throw new HttpError(404, 'Crop not found.')
    return rows[0]
  }
  if (typeof idOrName === 'string' && idOrName.trim()) {
    const { rows } = await query('SELECT * FROM crops WHERE lower(name_en) = lower($1) AND is_active = $2', [idOrName.trim(), true])
    if (!rows[0]) throw new HttpError(404, 'Crop not found.')
    return rows[0]
  }
  throw new HttpError(400, 'Crop ID must be a positive integer.')
}

export async function listCrops(req, res, next) {
  try {
    const lang = req.query.lang ? normalizeLanguage(req.query.lang) : 'en'
    const { rows } = await query(
      `SELECT crop_id, name_en, name_bn, is_active, created_at
       FROM crops
       WHERE is_active = $1
       ORDER BY crop_id ASC`,
      [true],
    )
    res.status(200).json({ crops: rows.map((row) => formatCrop(row, lang)) })
  } catch (error) {
    next(error)
  }
}

export async function getCropGuidance(req, res, next) {
  try {
    const lang = req.query.lang ? normalizeLanguage(req.query.lang) : 'en'
    const crop = await resolveActiveCrop(req.params.id)

    const [tipsRes, diseasesRes] = await Promise.all([
      query(
        `SELECT tip_id, crop_id, disease_id, tip_type, content_en, content_bn
         FROM care_tips
         WHERE crop_id = $1 AND disease_id IS NULL
         ORDER BY tip_id ASC`,
        [crop.crop_id],
      ),
      query(
        `SELECT disease_id, crop_id, name_en, name_bn, symptoms_en, symptoms_bn, is_active
         FROM diseases
         WHERE crop_id = $1 AND is_active = $2
         ORDER BY disease_id ASC`,
        [crop.crop_id, true],
      ),
    ])

    const grouped = {
      fertilizer: [],
      watering: [],
      cultivation: [],
    }
    for (const row of tipsRes.rows) {
      const tip = formatTip(row, lang)
      if (grouped[tip.tip_type]) grouped[tip.tip_type].push(tip)
    }

    res.status(200).json({
      crop: formatCrop(crop, lang),
      guidance: grouped,
      diseases: diseasesRes.rows.map((row) => formatDisease(row, lang)),
    })
  } catch (error) {
    next(error)
  }
}

export async function getCropDiseases(req, res, next) {
  try {
    const lang = req.query.lang ? normalizeLanguage(req.query.lang) : 'en'
    const cropId = parsePositiveInt(req.params.id, 'Crop ID')
    const cropRes = await query('SELECT * FROM crops WHERE crop_id = $1 AND is_active = $2', [cropId, true])
    if (!cropRes.rows[0]) {
      throw new HttpError(404, 'Crop not found.')
    }

    const { rows } = await query(
      `SELECT disease_id, crop_id, name_en, name_bn, symptoms_en, symptoms_bn, is_active
       FROM diseases
       WHERE crop_id = $1 AND is_active = $2
       ORDER BY disease_id ASC`,
      [cropId, true],
    )
    res.status(200).json({
      crop: formatCrop(cropRes.rows[0], lang),
      diseases: rows.map((row) => formatDisease(row, lang)),
    })
  } catch (error) {
    next(error)
  }
}
