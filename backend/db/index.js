import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'
import bcrypt from 'bcrypt'
import pg from 'pg'
import { POSTGRES_SCHEMA_SQL } from './postgres-schema.js'
import { SEED_CARE_TIPS, SEED_CROPS, SEED_DISEASES } from './seed-data.js'
import { SQLITE_SCHEMA_SQL } from './sqlite-schema.js'

const { Pool } = pg
const projectRoot = resolve(fileURLToPath(new URL('../..', import.meta.url)))

const PLACEHOLDER_ADMIN_PASSWORDS = new Set([
  'change-this-to-a-strong-password',
  'CHANGE_ME_TO_A_STRONG_PASSWORD',
])

let pgPool = null
let sqliteDb = null
let activeEngine = null

export function resolveDatabaseUrl(explicitUrl) {
  const candidates = [
    explicitUrl,
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL,
    process.env.POSTGRES_PRISMA_URL,
    process.env.POSTGRES_URL_NON_POOLING,
  ]
  for (const value of candidates) {
    if (typeof value === 'string' && value.trim()) return value.trim()
  }
  return ''
}

function buildPgPoolConfig(rawUrl) {
  const useSsl = process.env.DB_SSL === 'true' || /supabase\.co|neon\.tech|railway|pooler\.|sslmode=(?:require|verify-ca|verify-full)/i.test(rawUrl)
  let connectionString = rawUrl
  if (useSsl) {
    try {
      const parsed = new URL(rawUrl)
      // Avoid pg-connection-string sslmode=require deprecation/strict-CA error on pooled hosts
      parsed.searchParams.delete('sslmode')
      parsed.searchParams.delete('uselibpqcompat')
      connectionString = parsed.toString()
    } catch {
      // Keep original connection string if URL parsing fails
    }
  }
  return {
    connectionString,
    max: process.env.VERCEL ? 3 : 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
    ssl: useSsl ? { rejectUnauthorized: false } : undefined,
  }
}

function prepareSqliteSql(sql) {
  return sql.replace(/\$(\d+)/g, '?$1')
}

function normalizeParamForSqlite(value) {
  if (typeof value === 'boolean') return value ? 1 : 0
  if (value instanceof Date) return value.toISOString()
  return value === undefined ? null : value
}

export function mapDatabaseError(error) {
  if (!error) return error
  const code = error.code || ''
  const message = String(error.message || '')

  if (code === '23505' || code === 'SQLITE_CONSTRAINT_UNIQUE' || /UNIQUE constraint failed/i.test(message)) {
    const detail = /email/i.test(message) ? 'An account with this email already exists.' : 'A record with this value already exists.'
    return Object.assign(new Error(detail), { status: 409, cause: error })
  }
  if (code === '23503' || code === 'SQLITE_CONSTRAINT_FOREIGNKEY' || /FOREIGN KEY constraint failed/i.test(message)) {
    return Object.assign(
      new Error('Operation blocked by a related record. Disable the item with is_active instead of deleting it.'),
      { status: 409, cause: error },
    )
  }
  if (
    code === '23514'
    || code === '23502'
    || code === '22P02'
    || code === 'SQLITE_CONSTRAINT_CHECK'
    || code === 'SQLITE_CONSTRAINT_NOTNULL'
    || /CHECK constraint failed|NOT NULL constraint failed/i.test(message)
  ) {
    return Object.assign(new Error('Invalid data for database constraints.'), { status: 400, cause: error })
  }
  if (code === 'ECONNREFUSED' || code === 'ENOTFOUND' || code === '57P01') {
    return Object.assign(new Error('Database connection is currently unavailable.'), { status: 503, cause: error })
  }
  return Object.assign(new Error('Database error occurred.'), { status: 500, cause: error })
}

async function seedKnowledgeBase() {
  const existingCrops = await query('SELECT crop_id, name_en FROM crops')
  if (existingCrops.rows.length > 0) return

  const cropIdByName = new Map()
  for (const crop of SEED_CROPS) {
    const res = await query(
      `INSERT INTO crops (name_en, name_bn, is_active)
       VALUES ($1, $2, $3)
       ON CONFLICT (name_en) DO UPDATE SET name_bn = EXCLUDED.name_bn
       RETURNING crop_id, name_en`,
      [crop.name_en, crop.name_bn, true],
    )
    cropIdByName.set(res.rows[0].name_en, res.rows[0].crop_id)
  }

  const diseaseIdByKey = new Map()
  for (const disease of SEED_DISEASES) {
    const cropId = cropIdByName.get(disease.crop)
    if (!cropId) continue
    const res = await query(
      `INSERT INTO diseases (crop_id, name_en, name_bn, symptoms_en, symptoms_bn, is_active)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (crop_id, name_en) DO UPDATE
         SET name_bn = EXCLUDED.name_bn,
             symptoms_en = EXCLUDED.symptoms_en,
             symptoms_bn = EXCLUDED.symptoms_bn
       RETURNING disease_id`,
      [cropId, disease.name_en, disease.name_bn, disease.symptoms_en, disease.symptoms_bn, true],
    )
    diseaseIdByKey.set(`${disease.crop}::${disease.name_en}`, res.rows[0].disease_id)
  }

  for (const tip of SEED_CARE_TIPS) {
    const cropId = cropIdByName.get(tip.crop)
    if (!cropId) continue
    const diseaseId = tip.disease ? (diseaseIdByKey.get(`${tip.crop}::${tip.disease}`) ?? null) : null
    await query(
      `INSERT INTO care_tips (crop_id, disease_id, tip_type, content_en, content_bn)
       VALUES ($1, $2, $3, $4, $5)`,
      [cropId, diseaseId, tip.tip_type, tip.content_en, tip.content_bn],
    )
  }
}

async function ensureBootstrapAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD
  const name = process.env.ADMIN_NAME?.trim() || 'Administrator'

  if (!email || !password || PLACEHOLDER_ADMIN_PASSWORDS.has(password)) return
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return
  if (password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) return

  const existing = await query('SELECT user_id, role, is_active FROM users WHERE lower(email) = lower($1)', [email])
  if (!existing.rows[0]) {
    const passwordHash = await bcrypt.hash(password, 10)
    await query(
      `INSERT INTO users (name, email, password_hash, role, preferred_language, is_active)
       VALUES ($1, $2, $3, 'admin', 'en', true)`,
      [name.slice(0, 100), email.slice(0, 150), passwordHash],
    )
    return
  }

  const row = existing.rows[0]
  if (row.role !== 'admin' || !row.is_active) {
    await query(
      `UPDATE users SET role = 'admin', is_active = true WHERE user_id = $1`,
      [row.user_id],
    )
  }
}

export async function initDb(options = {}) {
  const databaseUrl = resolveDatabaseUrl(options.databaseUrl)
  if (databaseUrl) {
    if (pgPool && activeEngine === 'postgres') return getDbInfo()
    pgPool = new Pool(buildPgPoolConfig(databaseUrl))
    activeEngine = 'postgres'
    const client = await pgPool.connect()
    try {
      await client.query('SELECT 1')
      const schemaCheck = await client.query(
        "SELECT to_regclass('public.users') AS users_tbl, to_regclass('public.site_settings') AS settings_tbl",
      )
      if (!schemaCheck.rows[0]?.users_tbl || !schemaCheck.rows[0]?.settings_tbl) {
        await client.query(POSTGRES_SCHEMA_SQL)
      }
    } finally {
      client.release()
    }
    await seedKnowledgeBase()
    await ensureBootstrapAdmin()
    return getDbInfo()
  }

  if (sqliteDb && activeEngine === 'sqlite') return getDbInfo()
  const defaultSqlitePath = process.env.VERCEL
    ? '/tmp/smart_agri.db'
    : resolve(projectRoot, 'data/smart_agri.db')
  const targetPath = options.sqlitePath ?? process.env.SQLITE_PATH ?? defaultSqlitePath
  if (targetPath !== ':memory:') {
    mkdirSync(dirname(targetPath), { recursive: true })
  }
  sqliteDb = new DatabaseSync(targetPath)
  sqliteDb.exec('PRAGMA journal_mode = WAL;')
  sqliteDb.exec('PRAGMA foreign_keys = ON;')
  sqliteDb.exec(SQLITE_SCHEMA_SQL)
  activeEngine = 'sqlite'
  await seedKnowledgeBase()
  await ensureBootstrapAdmin()
  return getDbInfo()
}

export function getDbInfo() {
  return {
    engine: activeEngine || 'uninitialized',
    connected: Boolean(pgPool || sqliteDb),
    persistent: activeEngine === 'postgres' || !process.env.VERCEL,
    serverless: Boolean(process.env.VERCEL),
  }
}

export async function query(sql, params = []) {
  if (!activeEngine) await initDb()

  try {
    if (activeEngine === 'postgres') {
      const result = await pgPool.query(sql, params)
      return { rows: result.rows, rowCount: result.rowCount ?? result.rows.length }
    }

    const sqliteSql = prepareSqliteSql(sql).trim()
    const bound = params.map(normalizeParamForSqlite)
    const stmt = sqliteDb.prepare(sqliteSql)

    const returnsRows = /^(select|with|pragma)\b/i.test(sqliteSql) || /\breturning\b/i.test(sqliteSql)
    if (returnsRows) {
      const rows = stmt.all(...bound)
      return { rows, rowCount: rows.length }
    }
    const info = stmt.run(...bound)
    return { rows: [], rowCount: Number(info.changes ?? 0), lastInsertRowid: Number(info.lastInsertRowid ?? 0) }
  } catch (error) {
    if (error.status) throw error
    throw mapDatabaseError(error)
  }
}

export async function withTransaction(fn) {
  if (!activeEngine) await initDb()

  if (activeEngine === 'postgres') {
    const client = await pgPool.connect()
    try {
      await client.query('BEGIN')
      const txQuery = async (sql, params = []) => {
        try {
          const result = await client.query(sql, params)
          return { rows: result.rows, rowCount: result.rowCount ?? result.rows.length }
        } catch (error) {
          throw mapDatabaseError(error)
        }
      }
      const value = await fn(txQuery)
      await client.query('COMMIT')
      return value
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {})
      throw error
    } finally {
      client.release()
    }
  }

  sqliteDb.exec('BEGIN IMMEDIATE')
  try {
    const value = await fn(query)
    sqliteDb.exec('COMMIT')
    return value
  } catch (error) {
    sqliteDb.exec('ROLLBACK')
    throw error
  }
}

export async function closeDb() {
  if (pgPool) {
    await pgPool.end()
    pgPool = null
  }
  if (sqliteDb) {
    sqliteDb.close()
    sqliteDb = null
  }
  activeEngine = null
}
