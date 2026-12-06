import bcrypt from 'bcrypt'
import { loadEnvironment } from '../ai.js'
import { closeDb, initDb, query } from '../db/index.js'
import { validateEmail, validateName, validatePassword } from '../utils/http-error.js'

loadEnvironment()

function fail(message) {
  console.error(`\n✖ ${message}\n`)
  process.exit(1)
}

try {
  const email = validateEmail(process.env.ADMIN_EMAIL || '')
  const password = validatePassword(process.env.ADMIN_PASSWORD || '')
  const name = validateName(process.env.ADMIN_NAME || 'Administrator', 'ADMIN_NAME')

  const dbInfo = await initDb()
  const passwordHash = await bcrypt.hash(password, 10)

  const existing = await query('SELECT user_id FROM users WHERE lower(email) = lower($1)', [email])
  if (existing.rows[0]) {
    await query(
      `UPDATE users
       SET name = $1, password_hash = $2, role = 'admin', is_active = true
       WHERE user_id = $3`,
      [name, passwordHash, existing.rows[0].user_id],
    )
    console.log(`\n✅ Updated administrator ${email} (db: ${dbInfo.engine}).\n`)
  } else {
    await query(
      `INSERT INTO users (name, email, password_hash, role, preferred_language, is_active)
       VALUES ($1, $2, $3, 'admin', 'en', true)`,
      [name, email, passwordHash],
    )
    console.log(`\n✅ Created administrator ${email} (db: ${dbInfo.engine}).\n`)
  }
} catch (error) {
  fail(error.message || String(error))
} finally {
  await closeDb().catch(() => {})
}
