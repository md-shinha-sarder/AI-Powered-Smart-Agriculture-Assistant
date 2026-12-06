import { aiConfigured, aiProvider, analyzeLeaf, validateImage } from '../ai.js'
import { query } from '../db/index.js'
import { stripChemicalDosages } from '../services/safety-filter.js'
import { deleteStoredImage, saveDiagnosisBase64, saveDiagnosisImageBuffer } from '../services/storage-service.js'
import { HttpError, normalizeLanguage, parsePositiveInt, validateBoolean } from '../utils/http-error.js'

const LOW_CONFIDENCE_THRESHOLD = 60

async function resolveCrop({ cropId, cropName }) {
  if (cropId !== undefined && cropId !== null && cropId !== '') {
    const id = parsePositiveInt(cropId, 'Crop ID')
    const { rows } = await query('SELECT * FROM crops WHERE crop_id = $1 AND is_active = $2', [id, true])
    if (!rows[0]) throw new HttpError(404, 'Selected crop was not found or is inactive.')
    return rows[0]
  }
  if (typeof cropName === 'string' && cropName.trim()) {
    const { rows } = await query('SELECT * FROM crops WHERE lower(name_en) = lower($1) AND is_active = $2', [cropName.trim(), true])
    if (!rows[0]) throw new HttpError(404, 'Selected crop was not found or is inactive.')
    return rows[0]
  }
  throw new HttpError(400, 'Crop selection is required (crop_id or crop).')
}

async function logAnalysis({ userId, cropId, status, provider }) {
  try {
    await query(
      `INSERT INTO analysis_logs (user_id, crop_id, status, ai_provider)
       VALUES ($1, $2, $3, $4)`,
      [userId ?? null, cropId, status, provider ? String(provider).slice(0, 20) : null],
    )
  } catch (err) {
    console.error('[analysis_logs] Failed to record analysis log:', err.message)
  }
}

function formatDiagnosisRow(row) {
  return {
    diagnosis_id: Number(row.diagnosis_id),
    id: Number(row.diagnosis_id),
    user_id: Number(row.user_id),
    crop_id: Number(row.crop_id),
    crop: row.crop_name_en,
    crop_name_en: row.crop_name_en,
    crop_name_bn: row.crop_name_bn,
    disease_id: row.disease_id === null ? null : Number(row.disease_id),
    disease_name_en: row.disease_name_en ?? null,
    disease_name_bn: row.disease_name_bn ?? null,
    result: row.is_healthy ? 'Healthy' : (row.disease_name_en || row.symptom_summary?.split('.')[0]?.slice(0, 80) || 'Disease detected'),
    is_healthy: Boolean(row.is_healthy),
    confidence: Number(row.confidence),
    symptom_summary: row.symptom_summary || '',
    summary: row.symptom_summary || '',
    image_url: row.image_url || null,
    photo_thumb: row.image_url || null,
    image_key: row.image_key || null,
    created_at: row.created_at,
  }
}

export async function analyzeDiagnosis(req, res, next) {
  try {
    const body = req.body || {}
    const lang = normalizeLanguage(body.language ?? req.user?.preferred_language, 'en')
    const crop = await resolveCrop({
      cropId: body.crop_id,
      cropName: body.crop,
    })

    let imagePayload
    if (req.file) {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(req.file.mimetype)) {
        throw new HttpError(400, 'Use a JPG, PNG or WebP crop photo smaller than 5 MB.')
      }
      imagePayload = {
        mimeType: req.file.mimetype,
        data: req.file.buffer.toString('base64'),
      }
    } else if (body.image) {
      imagePayload = validateImage(body.image)
    } else {
      throw new HttpError(400, 'A leaf photo (JPG, PNG, or WebP) is required.')
    }

    const provider = aiProvider()
    if (!aiConfigured()) {
      await logAnalysis({
        userId: req.user?.user_id ?? null,
        cropId: crop.crop_id,
        status: 'ai_error',
        provider: 'none',
      })
      throw new HttpError(
        503,
        'Leaf analysis is not configured. Add GEMINI_API_KEY or OPENROUTER_API_KEY to the project .env file.',
      )
    }

    let aiResult
    try {
      aiResult = await analyzeLeaf({ crop: crop.name_en, image: imagePayload })
    } catch (aiError) {
      await logAnalysis({
        userId: req.user?.user_id ?? null,
        cropId: crop.crop_id,
        status: 'ai_error',
        provider,
      })
      throw new HttpError(aiError.status || 502, aiError.message || 'Leaf analysis is unavailable.')
    }

    const confidence = Math.max(0, Math.min(100, Math.round(Number(aiResult.confidence) || 0)))
    const lowConfidence = confidence < LOW_CONFIDENCE_THRESHOLD
    const isHealthy = /^healthy\b/i.test(String(aiResult.result || '').trim()) && !lowConfidence

    let matchedDisease = null
    if (!isHealthy) {
      const { rows: cropDiseases } = await query(
        `SELECT disease_id, crop_id, name_en, name_bn, symptoms_en, symptoms_bn
         FROM diseases
         WHERE crop_id = $1 AND is_active = $2`,
        [crop.crop_id, true],
      )
      const normalizedResult = String(aiResult.result || '').trim().toLowerCase()
      matchedDisease = cropDiseases.find(
        (d) => d.name_en.toLowerCase() === normalizedResult || d.name_bn.toLowerCase() === normalizedResult,
      ) || cropDiseases.find(
        (d) => normalizedResult.includes(d.name_en.toLowerCase()) || d.name_en.toLowerCase().includes(normalizedResult),
      ) || null
    }

    let dbTips = []
    if (matchedDisease) {
      const { rows: tipRows } = await query(
        `SELECT tip_id, tip_type, content_en, content_bn
         FROM care_tips
         WHERE crop_id = $1 AND disease_id = $2
         ORDER BY tip_id ASC`,
        [crop.crop_id, matchedDisease.disease_id],
      )
      dbTips = tipRows
    }

    const cleanedSummary = stripChemicalDosages(
      aiResult.summary || (lang === 'bn' ? matchedDisease?.symptoms_bn : matchedDisease?.symptoms_en) || '',
    )
    const cleanedSee = (Array.isArray(aiResult.see) ? aiResult.see : []).map(stripChemicalDosages).filter(Boolean)
    const aiActions = (Array.isArray(aiResult.actions) ? aiResult.actions : []).map(stripChemicalDosages).filter(Boolean)
    const kbTipsText = dbTips.map((t) => (lang === 'bn' ? t.content_bn : t.content_en))
    const mergedActions = [...new Set([...kbTipsText, ...aiActions])].slice(0, 6)

    if (lowConfidence) {
      const extensionAdvice = lang === 'bn'
        ? 'সঠিক পরামর্শের জন্য অনুগ্রহ করে নিকটস্থ কৃষি সম্প্রসারণ কর্মকর্তার সাথে যোগাযোগ করুন এবং দিনের আলোয় আরও স্পষ্ট ছবি তুলুন।'
        : 'Please consult a local agricultural extension officer before applying any treatment, and try taking a clearer photo in daylight.'
      if (!mergedActions.includes(extensionAdvice)) mergedActions.unshift(extensionAdvice)
    }

    // Store temp photo only if uploaded via multipart (or wait: keep image_url/image_key null for analyze if base64,
    // or save for authenticated user? Note FR-18: guests are never saved; POST /diagnoses saves photo + record.)
    let tempUpload = { image_url: null, image_key: null }
    if (req.file && req.user) {
      tempUpload = await saveDiagnosisImageBuffer(req.file.buffer, req.file.mimetype)
    }

    await logAnalysis({
      userId: req.user?.user_id ?? null,
      cropId: crop.crop_id,
      status: lowConfidence ? 'low_confidence' : 'success',
      provider,
    })

    res.status(200).json({
      crop_id: Number(crop.crop_id),
      crop: crop.name_en,
      crop_name_bn: crop.name_bn,
      disease_id: matchedDisease ? Number(matchedDisease.disease_id) : null,
      disease: matchedDisease
        ? {
            disease_id: Number(matchedDisease.disease_id),
            name_en: matchedDisease.name_en,
            name_bn: matchedDisease.name_bn,
            symptoms_en: matchedDisease.symptoms_en,
            symptoms_bn: matchedDisease.symptoms_bn,
          }
        : null,
      result: isHealthy ? 'Healthy' : (matchedDisease?.name_en || aiResult.result || 'Uncertain result'),
      is_healthy: isHealthy,
      confidence,
      low_confidence: lowConfidence,
      summary: cleanedSummary,
      symptoms: cleanedSummary,
      see: cleanedSee,
      actions: mergedActions,
      tips: dbTips.map((t) => ({
        tip_id: Number(t.tip_id),
        tip_type: t.tip_type,
        content_en: t.content_en,
        content_bn: t.content_bn,
        content: lang === 'bn' ? t.content_bn : t.content_en,
      })),
      image_url: tempUpload.image_url,
      image_key: tempUpload.image_key,
      early_info_notice: 'Early information only. Not a professional agricultural diagnosis.',
    })
  } catch (error) {
    next(error)
  }
}

export async function saveDiagnosis(req, res, next) {
  try {
    const body = req.body || {}
    const crop = await resolveCrop({
      cropId: body.crop_id,
      cropName: body.crop,
    })

    const isHealthy = body.is_healthy !== undefined
      ? validateBoolean(body.is_healthy, 'is_healthy')
      : String(body.result || '').trim().toLowerCase() === 'healthy'

    const rawConfidence = Number(body.confidence)
    if (!Number.isFinite(rawConfidence) || rawConfidence < 0 || rawConfidence > 100) {
      throw new HttpError(400, 'Confidence must be a number between 0 and 100.')
    }
    const confidence = Math.round(rawConfidence * 100) / 100

    let diseaseId = null
    if (!isHealthy && body.disease_id !== undefined && body.disease_id !== null && body.disease_id !== '') {
      diseaseId = parsePositiveInt(body.disease_id, 'Disease ID')
      const { rows: dRows } = await query(
        'SELECT disease_id FROM diseases WHERE disease_id = $1 AND crop_id = $2',
        [diseaseId, crop.crop_id],
      )
      if (!dRows[0]) {
        throw new HttpError(400, 'Disease does not belong to the selected crop.')
      }
    } else if (!isHealthy && typeof body.result === 'string' && body.result.trim()) {
      const { rows: dRows } = await query(
        'SELECT disease_id FROM diseases WHERE crop_id = $1 AND lower(name_en) = lower($2)',
        [crop.crop_id, body.result.trim()],
      )
      diseaseId = dRows[0]?.disease_id ?? null
    }

    let imageUrl = typeof body.image_url === 'string' && body.image_url.trim() ? body.image_url.trim() : null
    let imageKey = typeof body.image_key === 'string' && body.image_key.trim() ? body.image_key.trim().slice(0, 255) : null

    if (body.image_data && typeof body.image_data === 'string') {
      const mimeType = body.image_mime_type || 'image/jpeg'
      const saved = await saveDiagnosisBase64(body.image_data, mimeType)
      imageUrl = saved.image_url
      imageKey = saved.image_key
    } else if (body.photo_thumb && typeof body.photo_thumb === 'string' && body.photo_thumb.startsWith('data:image/')) {
      const match = /^data:(image\/(?:jpeg|png|webp));base64,(.+)$/i.exec(body.photo_thumb)
      if (match) {
        const saved = await saveDiagnosisBase64(match[2], match[1].toLowerCase())
        imageUrl = saved.image_url
        imageKey = saved.image_key
      }
    }

    const summaryText = stripChemicalDosages(
      typeof body.symptom_summary === 'string'
        ? body.symptom_summary
        : (typeof body.summary === 'string' ? body.summary : ''),
    ).slice(0, 2000)

    const { rows } = await query(
      `INSERT INTO diagnoses (user_id, crop_id, disease_id, image_url, image_key, is_healthy, confidence, symptom_summary)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING diagnosis_id`,
      [req.user.user_id, crop.crop_id, diseaseId, imageUrl, imageKey, isHealthy, confidence, summaryText],
    )

    const { rows: fullRows } = await query(
      `SELECT d.*, c.name_en AS crop_name_en, c.name_bn AS crop_name_bn,
              dis.name_en AS disease_name_en, dis.name_bn AS disease_name_bn
       FROM diagnoses d
       JOIN crops c ON c.crop_id = d.crop_id
       LEFT JOIN diseases dis ON dis.disease_id = d.disease_id
       WHERE d.diagnosis_id = $1`,
      [rows[0].diagnosis_id],
    )

    res.status(201).json({
      diagnosis_id: Number(rows[0].diagnosis_id),
      diagnosis: formatDiagnosisRow(fullRows[0]),
    })
  } catch (error) {
    next(error)
  }
}

export async function listDiagnoses(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1)
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20))
    const offset = (page - 1) * limit
    const sortDir = req.query.sort === 'oldest' ? 'ASC' : 'DESC'

    const filters = ['d.user_id = $1']
    const params = [req.user.user_id]

    if (req.query.crop_id) {
      params.push(parsePositiveInt(req.query.crop_id, 'Crop ID'))
      filters.push(`d.crop_id = $${params.length}`)
    } else if (req.query.crop && req.query.crop !== 'All') {
      params.push(String(req.query.crop).trim())
      filters.push(`lower(c.name_en) = lower($${params.length})`)
    }

    const whereClause = filters.join(' AND ')
    const countRes = await query(
      `SELECT COUNT(*) AS total
       FROM diagnoses d
       JOIN crops c ON c.crop_id = d.crop_id
       WHERE ${whereClause}`,
      params,
    )
    const total = Number(countRes.rows[0]?.total || 0)

    const listParams = [...params, limit, offset]
    const { rows } = await query(
      `SELECT d.*, c.name_en AS crop_name_en, c.name_bn AS crop_name_bn,
              dis.name_en AS disease_name_en, dis.name_bn AS disease_name_bn
       FROM diagnoses d
       JOIN crops c ON c.crop_id = d.crop_id
       LEFT JOIN diseases dis ON dis.disease_id = d.disease_id
       WHERE ${whereClause}
       ORDER BY d.created_at ${sortDir}, d.diagnosis_id ${sortDir}
       LIMIT $${listParams.length - 1} OFFSET $${listParams.length}`,
      listParams,
    )

    res.status(200).json({
      diagnoses: rows.map(formatDiagnosisRow),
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

export async function getDiagnosisDetail(req, res, next) {
  try {
    const diagnosisId = parsePositiveInt(req.params.id, 'Diagnosis ID')
    const { rows } = await query(
      `SELECT d.*, c.name_en AS crop_name_en, c.name_bn AS crop_name_bn,
              dis.name_en AS disease_name_en, dis.name_bn AS disease_name_bn,
              dis.symptoms_en AS disease_symptoms_en, dis.symptoms_bn AS disease_symptoms_bn
       FROM diagnoses d
       JOIN crops c ON c.crop_id = d.crop_id
       LEFT JOIN diseases dis ON dis.disease_id = d.disease_id
       WHERE d.diagnosis_id = $1 AND d.user_id = $2`,
      [diagnosisId, req.user.user_id],
    )

    if (!rows[0]) {
      throw new HttpError(404, 'Diagnosis not found.')
    }

    const row = rows[0]
    let tips = []
    if (row.disease_id) {
      const tipRes = await query(
        `SELECT tip_id, tip_type, content_en, content_bn
         FROM care_tips
         WHERE crop_id = $1 AND disease_id = $2
         ORDER BY tip_id ASC`,
        [row.crop_id, row.disease_id],
      )
      tips = tipRes.rows.map((t) => ({
        tip_id: Number(t.tip_id),
        tip_type: t.tip_type,
        content_en: t.content_en,
        content_bn: t.content_bn,
      }))
    }

    res.status(200).json({
      diagnosis: {
        ...formatDiagnosisRow(row),
        disease_symptoms_en: row.disease_symptoms_en ?? null,
        disease_symptoms_bn: row.disease_symptoms_bn ?? null,
        actions: tips.map((t) => t.content_en),
      },
      tips,
    })
  } catch (error) {
    next(error)
  }
}

export async function deleteDiagnosis(req, res, next) {
  try {
    const diagnosisId = parsePositiveInt(req.params.id, 'Diagnosis ID')
    const { rows } = await query(
      `DELETE FROM diagnoses
       WHERE diagnosis_id = $1 AND user_id = $2
       RETURNING diagnosis_id, image_key`,
      [diagnosisId, req.user.user_id],
    )

    if (!rows[0]) {
      throw new HttpError(404, 'Diagnosis not found.')
    }

    if (rows[0].image_key) {
      await deleteStoredImage(rows[0].image_key)
    }

    res.status(200).json({
      ok: true,
      diagnosis_id: Number(rows[0].diagnosis_id),
      message: 'Diagnosis deleted.',
    })
  } catch (error) {
    next(error)
  }
}
