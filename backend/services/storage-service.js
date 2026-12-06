import crypto from 'node:crypto'
import { existsSync, mkdirSync, unlinkSync, writeFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { HttpError } from '../utils/http-error.js'

const projectRoot = resolve(fileURLToPath(new URL('../..', import.meta.url)))
export const uploadsRoot = process.env.VERCEL ? '/tmp/smartagri-uploads' : resolve(projectRoot, 'uploads')
const diagnosesUploadsDir = resolve(uploadsRoot, 'diagnoses')

const MIME_TO_EXT = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
}

function supabaseStorageConfig() {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(/\/$/, '')
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  const bucket = process.env.SUPABASE_STORAGE_BUCKET?.trim() || 'leaf-photos'
  if (!url || !serviceKey) return null
  return { url, serviceKey, bucket }
}

async function uploadToSupabaseStorage(buffer, mimeType, objectKey) {
  const cfg = supabaseStorageConfig()
  if (!cfg) return null
  const endpoint = `${cfg.url}/storage/v1/object/${encodeURIComponent(cfg.bucket)}/${objectKey}`
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      apikey: cfg.serviceKey,
      Authorization: `Bearer ${cfg.serviceKey}`,
      'Content-Type': mimeType,
      'x-upsert': 'true',
    },
    body: buffer,
  })
  if (!response.ok) {
    throw new HttpError(502, 'Could not upload leaf photo to storage.')
  }
  return {
    image_key: objectKey,
    image_url: `${cfg.url}/storage/v1/object/public/${encodeURIComponent(cfg.bucket)}/${objectKey}`,
  }
}

async function deleteFromSupabaseStorage(objectKey) {
  const cfg = supabaseStorageConfig()
  if (!cfg) return false
  const endpoint = `${cfg.url}/storage/v1/object/${encodeURIComponent(cfg.bucket)}/${objectKey}`
  const response = await fetch(endpoint, {
    method: 'DELETE',
    headers: {
      apikey: cfg.serviceKey,
      Authorization: `Bearer ${cfg.serviceKey}`,
    },
  }).catch(() => null)
  return Boolean(response?.ok)
}

export async function saveDiagnosisImageBuffer(buffer, mimeType) {
  const ext = MIME_TO_EXT[mimeType]
  if (!ext) {
    throw new HttpError(400, 'Use a JPG, PNG or WebP crop photo smaller than 5 MB.')
  }
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new HttpError(400, 'Image file is empty.')
  }
  if (buffer.length > 5 * 1024 * 1024) {
    throw new HttpError(413, 'Image file must be smaller than 5 MB.')
  }

  const filename = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}.${ext}`
  const objectKey = `diagnoses/${filename}`

  const remote = await uploadToSupabaseStorage(buffer, mimeType, objectKey)
  if (remote) return remote

  // In serverless environments without Supabase Storage configured, keep inline thumbnail URL
  // rather than writing ephemeral files that disappear across cold starts.
  if (process.env.VERCEL) {
    return {
      image_key: null,
      image_url: `data:${mimeType};base64,${buffer.toString('base64')}`,
    }
  }

  mkdirSync(diagnosesUploadsDir, { recursive: true })
  const targetPath = resolve(diagnosesUploadsDir, filename)
  writeFileSync(targetPath, buffer)

  return {
    image_key: objectKey,
    image_url: `/uploads/${objectKey}`,
  }
}

export async function saveDiagnosisBase64(data, mimeType) {
  if (typeof data !== 'string' || !data.trim()) {
    throw new HttpError(400, 'Image data is required.')
  }
  const normalizedBase64 = data.replace(/^data:image\/[a-z0-9+.-]+;base64,/i, '').trim()
  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(normalizedBase64)) {
    throw new HttpError(400, 'Invalid base64 image payload.')
  }
  const buffer = Buffer.from(normalizedBase64, 'base64')
  return saveDiagnosisImageBuffer(buffer, mimeType)
}

export async function deleteStoredImage(imageKey) {
  if (!imageKey || typeof imageKey !== 'string') return false
  const cleaned = imageKey.replace(/^\/+/, '')

  if (supabaseStorageConfig()) {
    return deleteFromSupabaseStorage(cleaned)
  }

  const targetPath = resolve(uploadsRoot, cleaned)
  if (!targetPath.startsWith(`${uploadsRoot}${sep}`)) {
    return false
  }
  if (!existsSync(targetPath)) return false
  try {
    unlinkSync(targetPath)
    return true
  } catch {
    return false
  }
}
