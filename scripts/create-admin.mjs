import { createClient } from '@supabase/supabase-js'

const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
const email = process.env.ADMIN_EMAIL
const password = process.env.ADMIN_PASSWORD
const fullName = process.env.ADMIN_NAME || 'Administrator'

const SCHEMA_HINT = 'Run supabase/schema.sql in the Supabase dashboard → SQL Editor → New query → Run, then run `npm run create-admin` again.'

function fail(message, details) {
  console.error(`\n✖ ${message}\n`)
  if (details) console.error(`${details}\n`)
  process.exit(1)
}

if (!url) fail('Set SUPABASE_URL or VITE_SUPABASE_URL to your project URL.')
if (!serviceRoleKey) fail('Set SUPABASE_SERVICE_ROLE_KEY (Supabase → Project Settings → API keys → secret key).')
if (!email) fail('Set ADMIN_EMAIL to the administrator email address.')
if (!password || password.length < 8) fail('Set ADMIN_PASSWORD to a password with at least 8 characters.')

if (serviceRoleKey.startsWith('sb_publishable_')) {
  fail('SUPABASE_SERVICE_ROLE_KEY is the publishable key. Use the secret key instead (Project Settings → API keys → secret key).')
}
if (!serviceRoleKey.startsWith('sb_secret_') && serviceRoleKey.split('.').length !== 3) {
  fail('SUPABASE_SERVICE_ROLE_KEY does not look like a Supabase key. Copy the full secret key from Project Settings → API keys.')
}
if (password.length > 72) {
  fail(`ADMIN_PASSWORD is ${password.length} characters. Supabase Auth uses bcrypt, which rejects passwords longer than 72 bytes, so sign-in would always fail. Use a shorter password.`)
}

const admin = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
})

async function findUserByEmail(target) {
  let page = 1
  for (;;) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 })
    if (error) throw error
    const match = data.users.find((user) => user.email?.toLowerCase() === target.toLowerCase())
    if (match) return match
    if (data.users.length < 1000) return null
    page += 1
  }
}

async function ensureTablesExist() {
  const { error } = await admin.from('profiles').select('id', { head: true, count: 'exact' }).limit(1)
  if (!error) return
  if (error.code === 'PGRST205' || /could not find the table|schema cache/i.test(error.message)) {
    fail('The database tables do not exist yet, so the admin role cannot be saved.', SCHEMA_HINT)
  }
  throw error
}

try {
  try {
    await admin.auth.admin.listUsers({ page: 1, perPage: 1 })
  } catch (error) {
    const message = error?.message || String(error)
    if (/invalid api key|jwt|unauthorized|401|permission/i.test(message)) {
      fail('Supabase rejected the service-role key. Check that you copied the secret key (not the publishable key) for this project.', message)
    }
    throw error
  }

  await ensureTablesExist()

  let user = await findUserByEmail(email)
  if (user) {
    const { data, error } = await admin.auth.admin.updateUserById(user.id, {
      password,
      email_confirm: true,
      user_metadata: { ...user.user_metadata, full_name: user.user_metadata?.full_name || fullName },
    })
    if (error) throw error
    user = data.user
    console.log(`Updated the existing Supabase user ${email}.`)
  } else {
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    })
    if (error) throw error
    user = data.user
    console.log(`Created the Supabase user ${email}.`)
  }

  const { error: profileError } = await admin.from('profiles').upsert({
    id: user.id,
    email,
    full_name: fullName,
    role: 'admin',
  }, { onConflict: 'id' })

  if (profileError) {
    if (profileError.code === 'PGRST205' || /could not find the table|schema cache/i.test(profileError.message)) {
      fail('The profiles table does not exist yet.', SCHEMA_HINT)
    }
    throw profileError
  }

  console.log(`\n✅ ${email} is now an administrator.`)
  console.log('   Sign in at the app → Admin login with that email and password.\n')
} catch (error) {
  fail(error.message || String(error))
}
