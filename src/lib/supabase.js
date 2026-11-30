import { createClient } from '@supabase/supabase-js'

export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
export const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const supabase = supabaseUrl && supabasePublishableKey
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
    })
  : null

export const isSupabaseConfigured = Boolean(supabase)

/**
 * Google sign-in has to be enabled in the Supabase dashboard
 * (Authentication -> Providers -> Google). The public settings endpoint tells us
 * whether it is available so the UI can show a clear message instead of failing.
 */
export async function isGoogleProviderEnabled() {
  if (!supabase) return false
  try {
    const response = await fetch(`${supabaseUrl}/auth/v1/settings`, {
      headers: { apikey: supabasePublishableKey },
    })
    if (!response.ok) return false
    const settings = await response.json()
    return Boolean(settings?.external?.google)
  } catch {
    return false
  }
}

const authMessages = {
  'Invalid login credentials': 'Incorrect email or password.',
  'Email not confirmed': 'Please confirm your email address before signing in.',
  'User already registered': 'An account with this email already exists.',
  'Password should be at least 6 characters': 'Use a password with at least 6 characters.',
}

export function friendlyAuthError(message) {
  if (!message) return 'Something went wrong. Please try again.'
  return authMessages[message] ?? message
}

export function isMissingTableError(error) {
  if (!error) return false
  return error.code === 'PGRST205' || /could not find the table|does not exist|schema cache/i.test(error.message ?? '')
}
