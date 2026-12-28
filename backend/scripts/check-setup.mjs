import { aiConfigured, aiProvider, loadEnvironment } from '../ai.js'
import { closeDb, initDb, query } from '../db/index.js'

loadEnvironment()

const REQUIRED_TABLES = ['users', 'crops', 'diseases', 'diagnoses', 'care_tips', 'analysis_logs', 'site_settings']
const results = []


function record(name, ok, detail, fix = '') {
  results.push({ name, ok, detail, fix })
}

try {
  const dbInfo = await initDb()
  record('Database engine', true, dbInfo.engine)

  for (const table of REQUIRED_TABLES) {
    try {
      const { rows } = await query(`SELECT COUNT(*) AS count FROM ${table}`)
      record(`Table ${table}`, true, `${rows[0]?.count ?? 0} rows`)
    } catch (error) {
      record(`Table ${table}`, false, error.message, 'Run database/schema.sql and database/seed.sql')
    }
  }

  const jwtConfigured = Boolean(process.env.JWT_SECRET?.trim() || process.env.SUPABASE_JWT_SECRET?.trim())
  record(
    'JWT_SECRET',
    jwtConfigured,
    jwtConfigured ? 'configured' : 'missing (dev ephemeral secret will be used locally)',
    'Set JWT_SECRET in .env before production deployment',
  )

  record(
    'AI provider',
    aiConfigured(),
    aiConfigured() ? aiProvider() : 'none (diagnose disabled, chat uses local guidance)',
    'Add GEMINI_API_KEY or OPENROUTER_API_KEY to .env',
  )
} finally {
  await closeDb().catch(() => {})
}

const pad = Math.max(...results.map((r) => r.name.length))
console.log('')
for (const r of results) {
  console.log(`${r.ok ? '✔' : '✖'} ${r.name.padEnd(pad)}  ${r.detail}`)
}
const failures = results.filter((r) => !r.ok)
if (failures.length) {
  console.log('\nRecommendations:')
  for (const f of failures) console.log(`  • ${f.name}: ${f.fix}`)
}
console.log(`\n${results.length - failures.length}/${results.length} checks passed.\n`)
