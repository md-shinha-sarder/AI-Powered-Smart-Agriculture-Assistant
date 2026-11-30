// Setup checker: verifies the Supabase project, tables, auth providers and AI keys.
// Run with: npm run check-setup
const url = (process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '').replace(/\/$/, '')
const publishableKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const geminiKey = process.env.GEMINI_API_KEY
const openRouterKey = process.env.OPENROUTER_API_KEY

const TABLES = ['profiles', 'conversations', 'messages', 'knowledge_base', 'diagnoses', 'ai_errors']
const results = []

function record(name, ok, detail, fix) {
  results.push({ name, ok, detail, fix })
}

async function getJson(path, key) {
  const response = await fetch(`${url}${path}`, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  })
  const text = await response.text()
  let body
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    body = text
  }
  return { status: response.status, body }
}

async function main() {
  record('Project URL', Boolean(url), url || 'missing', 'Add VITE_SUPABASE_URL to .env')
  record('Publishable key', Boolean(publishableKey), publishableKey ? 'present' : 'missing', 'Add VITE_SUPABASE_PUBLISHABLE_KEY to .env')

  if (!url || !publishableKey) {
    return
  }

  const settings = await getJson('/auth/v1/settings', publishableKey)
  if (settings.status === 200) {
    const providers = settings.body?.external ?? {}
    record('Auth reachable', true, `email=${settings.body?.email ?? false}`)
    record(
      'Google provider',
      providers.google === true,
      providers.google ? 'enabled' : 'disabled',
      'Supabase → Authentication → Providers → Google → enable and add the client ID/secret',
    )
    record(
      'Email sign-in',
      settings.body?.email !== false,
      settings.body?.email === false ? 'disabled' : 'enabled',
      'Supabase → Authentication → Providers → Email → enable',
    )
    record(
      'Email confirmation',
      settings.body?.mailer_autoconfirm === true,
      settings.body?.mailer_autoconfirm ? 'auto-confirmed (good for admin login)' : 'confirmation required',
      'Supabase → Authentication → Sign In / Up → disable "Confirm email" for instant admin login',
    )
  } else {
    record('Auth reachable', false, `HTTP ${settings.status}`, 'Check VITE_SUPABASE_URL and the publishable key')
  }

  const missing = []
  for (const table of TABLES) {
    const { status, body } = await getJson(`/rest/v1/${table}?select=*&limit=0`, publishableKey)
    const missingTable = status === 404 || body?.code === 'PGRST205'
    if (missingTable) missing.push(table)
    record(`Table ${table}`, !missingTable, missingTable ? 'missing' : `HTTP ${status}`, 'Run supabase/schema.sql in the SQL Editor')
  }
  if (missing.length === 0) {
    record('Schema', true, 'all tables present')
  }

  record('Service-role key', Boolean(serviceRoleKey), serviceRoleKey ? 'present' : 'missing', 'Add SUPABASE_SERVICE_ROLE_KEY to .env to create the admin automatically')
  record(
    'AI key',
    Boolean(geminiKey || openRouterKey),
    geminiKey ? 'Gemini' : openRouterKey ? 'OpenRouter' : 'none (diagnose disabled, chat uses local guidance)',
    'Add GEMINI_API_KEY or OPENROUTER_API_KEY to .env, then run npm run server',
  )
}

await main()

const pad = Math.max(...results.map((item) => item.name.length))
console.log('')
for (const item of results) {
  console.log(`${item.ok ? '✔' : '✖'} ${item.name.padEnd(pad)}  ${item.detail}`)
}
const failures = results.filter((item) => !item.ok)
if (failures.length) {
  console.log('\nFixes:')
  for (const item of failures) console.log(`  • ${item.name}: ${item.fix}`)
}
console.log(`\n${results.length - failures.length}/${results.length} checks passed.\n`)
process.exitCode = failures.length ? 1 : 0
