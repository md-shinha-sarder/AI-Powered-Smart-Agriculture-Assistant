import assert from 'node:assert/strict'
import { existsSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { after, before, describe, it } from 'node:test'
import jwt from 'jsonwebtoken'
import vercelHandler, { normalizeVercelRequestUrl } from '../../api/index.js'
import { createApp } from '../app.js'
import { closeDb, initDb, query, resolveDatabaseUrl } from '../db/index.js'
import { uploadsRoot } from '../services/storage-service.js'

process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = 'test-jwt-secret-for-automated-suite'
process.env.SQLITE_PATH = ':memory:'
process.env.ADMIN_EMAIL = 'admin@smartagri.test'
process.env.ADMIN_PASSWORD = 'AdminPass123!'
process.env.ADMIN_NAME = 'System Admin'
delete process.env.DATABASE_URL
delete process.env.POSTGRES_URL
delete process.env.POSTGRES_PRISMA_URL
delete process.env.POSTGRES_URL_NON_POOLING
delete process.env.GEMINI_API_KEY
delete process.env.OPENROUTER_API_KEY

let server
let baseUrl
let farmerToken = ''
let farmerId = 0
let secondFarmerToken = ''
let adminToken = ''
let savedDiagnosisId = 0
let savedImageKey = ''

const SAMPLE_PNG_BASE64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='

async function api(path, { method = 'GET', token = '', body, rawBody, headers = {} } = {}) {
  const reqHeaders = { ...headers }
  if (token) reqHeaders.Authorization = `Bearer ${token}`
  let payload = rawBody
  if (body !== undefined) {
    reqHeaders['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }
  const response = await fetch(`${baseUrl}${path}`, { method, headers: reqHeaders, body: payload })
  const data = await response.json().catch(() => ({}))
  return { status: response.status, data }
}

before(async () => {
  await initDb({ sqlitePath: ':memory:' })

  const app = createApp()
  await new Promise((resolveStart) => {
    server = app.listen(0, '127.0.0.1', () => {
      const address = server.address()
      baseUrl = `http://127.0.0.1:${address.port}`
      resolveStart()
    })
  })
})

after(async () => {
  if (savedImageKey) {
    const leftover = resolve(uploadsRoot, savedImageKey)
    if (existsSync(leftover)) rmSync(leftover, { force: true })
  }
  await new Promise((resolveClose) => server.close(resolveClose))
  await closeDb()
})

describe('Database & Health', () => {
  it('returns healthy DB, JWT, and server status', async () => {
    const res = await api('/api/health')
    assert.equal(res.status, 200)
    assert.equal(res.data.ok, true)
    assert.equal(res.data.jwtConfigured, true)
    assert.equal(res.data.database.connected, true)

    const rootRes = await api('/api')
    assert.equal(rootRes.status, 200)
    assert.equal(rootRes.data.ok, true)
  })

  it('seeds crops, diseases, and care_tips matching Week 04 ER schema', async () => {
    const cropsRes = await api('/api/crops')
    assert.equal(cropsRes.status, 200)
    assert.equal(cropsRes.data.crops.length, 6)

    const rice = cropsRes.data.crops.find((c) => c.name_en === 'Rice')
    assert.ok(rice)
    const guideRes = await api(`/api/crops/${rice.crop_id}/guidance?lang=bn`)
    assert.equal(guideRes.status, 200)
    assert.ok(guideRes.data.guidance.fertilizer.length > 0)
    assert.ok(guideRes.data.guidance.watering.length > 0)
    assert.ok(guideRes.data.guidance.cultivation.length > 0)
    assert.ok(guideRes.data.diseases.length >= 3)

    const diseasesRes = await api(`/api/crops/${rice.crop_id}/diseases`)
    assert.equal(diseasesRes.status, 200)
    assert.ok(diseasesRes.data.diseases.length >= 3)

    const badCropId = await api('/api/crops/abc/diseases')
    assert.equal(badCropId.status, 400)

    const missingCrop = await api('/api/crops/99999/guidance')
    assert.equal(missingCrop.status, 404)
  })
})

describe('Authentication System (bcrypt + HS256 JWT)', () => {
  it('registers a user with bcrypt password hash and issues HS256 JWT', async () => {
    const res = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'Rahim Uddin', email: 'rahim@example.com', password: 'Password123!', preferred_language: 'bn' },
    })
    assert.equal(res.status, 201)
    assert.ok(res.data.token)
    assert.equal(res.data.user.role, 'user')
    assert.equal(res.data.user.preferred_language, 'bn')
    farmerToken = res.data.token
    farmerId = res.data.user.user_id

    const decoded = jwt.decode(farmerToken, { complete: true })
    assert.equal(decoded.header.alg, 'HS256')
    assert.equal(decoded.payload.sub, String(farmerId))
    assert.equal(decoded.payload.admin, false)

    const dbUser = await query('SELECT password_hash FROM users WHERE user_id = $1', [farmerId])
    assert.ok(dbUser.rows[0].password_hash.startsWith('$2b$'))
  })

  it('rejects duplicate email and invalid inputs', async () => {
    const dup = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'Rahim Clone', email: 'RAHIM@example.com', password: 'Password123!' },
    })
    assert.equal(dup.status, 409)

    const shortPw = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'Short Pw', email: 'short@example.com', password: '123' },
    })
    assert.equal(shortPw.status, 400)

    const badEmail = await api('/api/auth/register', {
      method: 'POST',
      body: { name: 'Bad Email', email: 'not-an-email', password: 'Password123!' },
    })
    assert.equal(badEmail.status, 400)
  })

  it('logs in with valid credentials and rejects wrong password', async () => {
    const bad = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'rahim@example.com', password: 'WrongPassword!' },
    })
    assert.equal(bad.status, 401)

    const good = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'rahim@example.com', password: 'Password123!' },
    })
    assert.equal(good.status, 200)
    assert.ok(good.data.token)
    farmerToken = good.data.token
  })

  it('gets and updates user profile with JWT and flat aliases', async () => {
    const unauth = await api('/api/users/profile')
    assert.equal(unauth.status, 401)

    const profile = await api('/api/profile', { token: farmerToken })
    assert.equal(profile.status, 200)
    assert.equal(profile.data.user.email, 'rahim@example.com')

    const updated = await api('/api/users/profile', {
      method: 'PUT',
      token: farmerToken,
      body: { name: 'Karim Farmer', preferred_language: 'en' },
    })
    assert.equal(updated.status, 200)
    assert.equal(updated.data.user.name, 'Karim Farmer')
    assert.equal(updated.data.user.preferred_language, 'en')

    const badLang = await api('/api/users/profile', {
      method: 'PUT',
      token: farmerToken,
      body: { preferred_language: 'fr' },
    })
    assert.equal(badLang.status, 400)
  })

  it('immediately revokes JWT on logout (FR-04)', async () => {
    const reg2 = await api('/api/register', {
      method: 'POST',
      body: { name: 'Second Farmer', email: 'second@example.com', password: 'Password123!' },
    })
    assert.equal(reg2.status, 201)
    secondFarmerToken = reg2.data.token

    const logoutRes = await api('/api/logout', { method: 'POST', token: secondFarmerToken })
    assert.equal(logoutRes.status, 200)

    const afterLogout = await api('/api/users/profile', { token: secondFarmerToken })
    assert.equal(afterLogout.status, 401)

    const reLogin = await api('/api/login', {
      method: 'POST',
      body: { email: 'second@example.com', password: 'Password123!' },
    })
    assert.equal(reLogin.status, 200)
    secondFarmerToken = reLogin.data.token
  })
})

describe('Diagnoses, Multipart Upload, Chat, and Privacy (NFR-07)', () => {
  it('saves, lists, isolates per-user, and deletes diagnosis + image', async () => {
    const saveRes = await api('/api/diagnoses', {
      method: 'POST',
      token: farmerToken,
      body: {
        crop_id: 1,
        disease_id: 1,
        is_healthy: false,
        confidence: 88.5,
        symptom_summary: 'Spindle-shaped spots with grey centres.',
        image_data: SAMPLE_PNG_BASE64,
        image_mime_type: 'image/png',
      },
    })
    assert.equal(saveRes.status, 201)
    savedDiagnosisId = saveRes.data.diagnosis_id
    savedImageKey = saveRes.data.diagnosis.image_key
    assert.ok(savedImageKey)
    assert.equal(existsSync(resolve(uploadsRoot, savedImageKey)), true)

    const listRes = await api('/api/diagnoses', { token: farmerToken })
    assert.equal(listRes.status, 200)
    assert.equal(listRes.data.diagnoses.length, 1)

    const otherRead = await api(`/api/diagnoses/${savedDiagnosisId}`, { token: secondFarmerToken })
    assert.equal(otherRead.status, 404)
    const otherDelete = await api(`/api/diagnoses/${savedDiagnosisId}`, { method: 'DELETE', token: secondFarmerToken })
    assert.equal(otherDelete.status, 404)

    const ownerRead = await api(`/api/diagnoses/${savedDiagnosisId}`, { token: farmerToken })
    assert.equal(ownerRead.status, 200)
    assert.ok(ownerRead.data.tips.length > 0)

    const delRes = await api(`/api/diagnoses/${savedDiagnosisId}`, { method: 'DELETE', token: farmerToken })
    assert.equal(delRes.status, 200)
    assert.equal(existsSync(resolve(uploadsRoot, savedImageKey)), false)
  })

  it('validates multipart upload and logs AI unavailable cleanly', async () => {
    const badConfidence = await api('/api/diagnoses', {
      method: 'POST',
      token: farmerToken,
      body: { crop_id: 1, is_healthy: true, confidence: 150 },
    })
    assert.equal(badConfidence.status, 400)

    const form = new FormData()
    form.append('crop_id', '1')
    form.append('image', new Blob([Buffer.from(SAMPLE_PNG_BASE64, 'base64')], { type: 'image/png' }), 'leaf.png')
    const multipartResp = await fetch(`${baseUrl}/api/diagnoses/analyze`, { method: 'POST', body: form })
    assert.equal(multipartResp.status, 503)

    const logs = await query("SELECT * FROM analysis_logs WHERE status = 'ai_error'")
    assert.ok(logs.rows.length >= 1)
    assert.equal(logs.rows[0].user_id, null)
  })

  it('validates chat requests and returns 503 when AI key is absent', async () => {
    const emptyMsg = await api('/api/chat', { method: 'POST', body: { message: '   ' } })
    assert.equal(emptyMsg.status, 400)

    const unconfiguredChat = await api('/api/chat', {
      method: 'POST',
      body: { message: 'Why are rice leaves yellow?', crop: 'Rice', language: 'en' },
    })
    assert.equal(unconfiguredChat.status, 503)
  })
})

describe('Admin RBAC, Knowledge Base CRUD, and Error Handling', () => {
  it('blocks non-admin from admin endpoints and allows admin login', async () => {
    const forbidden = await api('/api/admin/stats', { token: farmerToken })
    assert.equal(forbidden.status, 403)

    const adminLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@smartagri.test', password: 'AdminPass123!' },
    })
    assert.equal(adminLogin.status, 200)
    assert.equal(adminLogin.data.user.role, 'admin')
    adminToken = adminLogin.data.token

    const stats = await api('/api/admin/stats', { token: adminToken })
    assert.equal(stats.status, 200)
    assert.ok(stats.data.total_users >= 3)

    const usersRes = await api('/api/admin/users', { token: adminToken })
    assert.equal(usersRes.status, 200)
    assert.ok(usersRes.data.users.length >= 3)
  })

  it('supports full admin CRUD for crops, diseases, and care tips with FK and dosage protections', async () => {
    const createCrop = await api('/api/admin/crops', {
      method: 'POST',
      token: adminToken,
      body: { name_en: 'Wheat', name_bn: 'গম', is_active: true },
    })
    assert.equal(createCrop.status, 201)
    const wheatId = createCrop.data.crop.crop_id

    const updateCrop = await api(`/api/admin/crops/${wheatId}`, {
      method: 'PUT',
      token: adminToken,
      body: { name_en: 'Winter Wheat', is_active: true },
    })
    assert.equal(updateCrop.status, 200)
    assert.equal(updateCrop.data.crop.name_en, 'Winter Wheat')

    const createDisease = await api('/api/admin/diseases', {
      method: 'POST',
      token: adminToken,
      body: {
        crop_id: wheatId,
        name_en: 'Wheat Rust',
        name_bn: 'গমের মরিচা রোগ',
        symptoms_en: 'Orange-brown pustules on leaves.',
        symptoms_bn: 'পাতায় কমলা-বাদামী দাগ।',
      },
    })
    assert.equal(createDisease.status, 201)
    const diseaseId = createDisease.data.disease.disease_id

    const createTip = await api('/api/admin/care-tips', {
      method: 'POST',
      token: adminToken,
      body: {
        crop_id: wheatId,
        disease_id: diseaseId,
        tip_type: 'prevention',
        content_en: 'Plant rust-tolerant varieties.',
        content_bn: 'মরিচা প্রতিরোধী জাত চাষ করুন।',
      },
    })
    assert.equal(createTip.status, 201)
    const tipId = createTip.data.care_tip.tip_id

    const delTip = await api(`/api/admin/care-tips/${tipId}`, { method: 'DELETE', token: adminToken })
    assert.equal(delTip.status, 200)

    const delDisease = await api(`/api/admin/diseases/${diseaseId}`, { method: 'DELETE', token: adminToken })
    assert.equal(delDisease.status, 200)

    const delWheat = await api(`/api/admin/crops/${wheatId}`, { method: 'DELETE', token: adminToken })
    assert.equal(delWheat.status, 200)

    const restrictDelete = await api('/api/admin/crops/1', { method: 'DELETE', token: adminToken })
    assert.equal(restrictDelete.status, 409)

    const dosageTip = await api('/api/admin/care-tips', {
      method: 'POST',
      token: adminToken,
      body: {
        crop_id: 1,
        tip_type: 'care',
        content_en: 'Spray 20 ml/L of pesticide immediately.',
        content_bn: 'প্রতি লিটারে ২০ মিলি স্প্রে করুন।',
      },
    })
    assert.equal(dosageTip.status, 400)
  })

  it('deactivates and reactivates a user cleanly', async () => {
    const deactivate = await api(`/api/admin/users/${farmerId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { is_active: false },
    })
    assert.equal(deactivate.status, 200)
    assert.equal(deactivate.data.user.is_active, false)

    const blockedProfile = await api('/api/users/profile', { token: farmerToken })
    assert.equal(blockedProfile.status, 403)

    const blockedLogin = await api('/api/auth/login', {
      method: 'POST',
      body: { email: 'rahim@example.com', password: 'Password123!' },
    })
    assert.equal(blockedLogin.status, 403)

    const reactivate = await api(`/api/admin/users/${farmerId}/status`, {
      method: 'PATCH',
      token: adminToken,
      body: { is_active: true },
    })
    assert.equal(reactivate.status, 200)
    assert.equal(reactivate.data.user.is_active, true)
  })

  it('handles malformed JSON and unknown routes without crashing', async () => {
    const badJson = await api('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      rawBody: '{bad-json',
    })
    assert.equal(badJson.status, 400)

    const missingRoute = await api('/api/does-not-exist')
    assert.equal(missingRoute.status, 404)
  })
})

describe('Vercel Serverless Entrypoint & Settings', () => {
  it('normalizes rewritten Vercel paths and preserves direct /api paths', () => {
    assert.equal(normalizeVercelRequestUrl('/api/index?__path=crops/1/guidance&lang=bn'), '/api/crops/1/guidance?lang=bn')
    assert.equal(normalizeVercelRequestUrl('/api/index?__path=health'), '/api/health')
    assert.equal(normalizeVercelRequestUrl('/api/crops/1/guidance?lang=en'), '/api/crops/1/guidance?lang=en')
    assert.equal(typeof vercelHandler, 'function')
  })

  it('resolves DATABASE_URL or Vercel POSTGRES_URL env vars', () => {
    process.env.POSTGRES_URL = 'postgres://user:pass@host:6543/postgres?sslmode=require'
    assert.equal(resolveDatabaseUrl(), 'postgres://user:pass@host:6543/postgres?sslmode=require')
    delete process.env.POSTGRES_URL
  })

  it('reads public settings and lets admin update site settings', async () => {
    const pub = await api('/api/settings')
    assert.equal(pub.status, 200)
    assert.equal(pub.data.settings.site_name, 'Smart Agri Assistant')

    const updated = await api('/api/admin/settings', {
      method: 'PUT',
      token: adminToken,
      body: {
        site_name: 'Smart Agri BD',
        tagline: 'Crop guidance',
        primary_color: '#1f4fd8',
        maintenance_mode: false,
      },
    })
    assert.equal(updated.status, 200)
    assert.equal(updated.data.settings.site_name, 'Smart Agri BD')
  })
})
