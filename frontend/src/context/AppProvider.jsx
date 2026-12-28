import { useCallback, useEffect, useMemo, useState } from 'react'
import { AppContext } from './app-context.js'
import { apiRequest, getAuthToken, setAuthToken } from '../lib/api.js'
import { checkAiHealth, crops as fallbackCrops, fetchSupportedCrops } from '../lib/ai.js'
import { translate } from '../lib/i18n.js'

const GUEST_KEY = 'smartagri-guest'
const LANGUAGE_KEY = 'smartagri-language'
const LAST_RESULT_KEY = 'smartagri-last-result'

function readLastResult() {
  try {
    return JSON.parse(sessionStorage.getItem(LAST_RESULT_KEY) ?? 'null')
  } catch {
    return null
  }
}

export default function AppProvider({ children }) {
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(() => Boolean(getAuthToken()))
  const [guest, setGuest] = useState(() => localStorage.getItem(GUEST_KEY) === '1')
  const [language, setLanguageState] = useState(() => localStorage.getItem(LANGUAGE_KEY) || 'English')
  const [conversations, setConversations] = useState([])
  const [diagnoses, setDiagnoses] = useState([])
  const [diagnosesLoading, setDiagnosesLoading] = useState(false)
  const [supportedCrops, setSupportedCrops] = useState(() => fallbackCrops.map((name, idx) => ({ crop_id: idx + 1, name_en: name, name_bn: name })))
  const [lastResult, setLastResultState] = useState(readLastResult)
  const [aiReady, setAiReady] = useState(false)

  const setLanguage = useCallback((next) => {
    const value = next === 'Bangla' || next === 'bn' ? 'Bangla' : 'English'
    setLanguageState(value)
    localStorage.setItem(LANGUAGE_KEY, value)
  }, [])

  const t = useCallback((key) => translate(language, key), [language])

  useEffect(() => {
    let active = true
    const token = getAuthToken()
    if (!token) return
    apiRequest('/api/users/profile', { token })
      .then((data) => {
        if (!active) return
        setUser(data.user)
        localStorage.removeItem(GUEST_KEY)
        setGuest(false)
        if (data.user?.language) setLanguage(data.user.language)
      })
      .catch(() => {
        if (!active) return
        setAuthToken('')
        setUser(null)
      })
      .finally(() => {
        if (active) setAuthLoading(false)
      })
    return () => { active = false }
  }, [setLanguage])

  useEffect(() => {
    let active = true
    checkAiHealth().then((ready) => {
      if (active) setAiReady(ready)
    })
    fetchSupportedCrops(language === 'Bangla' ? 'bn' : 'en')
      .then((rows) => {
        if (active && rows.length > 0) setSupportedCrops(rows)
      })
      .catch(() => {})
    return () => { active = false }
  }, [language])

  useEffect(() => {
    let active = true
    apiRequest('/api/settings')
      .then((data) => {
        if (!active) return
        const settings = data.settings || {}
        if (settings.site_name) document.title = settings.site_name
        if (/^#[0-9a-f]{6}$/i.test(settings.primary_color || '')) {
          document.documentElement.style.setProperty('--blue', settings.primary_color)
        }
      })
      .catch(() => {})
    return () => { active = false }
  }, [])

  useEffect(() => {
    let active = true
    async function loadDiagnoses() {
      if (!user) return
      setDiagnosesLoading(true)
      try {
        const data = await apiRequest('/api/diagnoses?limit=100')
        if (active) setDiagnoses(data.diagnoses ?? [])
      } catch {
        if (active) setDiagnoses([])
      } finally {
        if (active) setDiagnosesLoading(false)
      }
    }
    loadDiagnoses()
    return () => { active = false }
  }, [user])

  const adoptSession = useCallback(({ token, user: nextUser }) => {
    if (token) setAuthToken(token)
    setUser(nextUser ?? null)
    setAuthLoading(false)
    if (nextUser) {
      localStorage.removeItem(GUEST_KEY)
      setGuest(false)
      if (nextUser.language) setLanguage(nextUser.language)
    }
  }, [setLanguage])

  const continueAsGuest = useCallback(() => {
    localStorage.setItem(GUEST_KEY, '1')
    setGuest(true)
    setConversations([])
    setDiagnoses([])
    setLastResultState(null)
    try { sessionStorage.removeItem(LAST_RESULT_KEY) } catch { /* ignore */ }
  }, [])

  const signOut = useCallback(async () => {
    const token = getAuthToken()
    if (token) {
      try {
        await apiRequest('/api/auth/logout', { method: 'POST', token })
      } catch {
        // Ignore network errors while logging out.
      }
    }
    setAuthToken('')
    setUser(null)
    setConversations([])
    setDiagnoses([])
    setLastResultState(null)
    try { sessionStorage.removeItem(LAST_RESULT_KEY) } catch { /* ignore */ }
    localStorage.removeItem(GUEST_KEY)
    setGuest(false)
  }, [])

  const setLastResult = useCallback((value) => {
    setLastResultState(value)
    try {
      if (value) sessionStorage.setItem(LAST_RESULT_KEY, JSON.stringify(value))
      else sessionStorage.removeItem(LAST_RESULT_KEY)
    } catch {
      // Session storage can be unavailable in private mode.
    }
  }, [])

  const saveProfile = useCallback(async (patch) => {
    const data = await apiRequest('/api/users/profile', {
      method: 'PUT',
      body: {
        name: patch.name ?? patch.full_name,
        preferred_language: patch.preferred_language ?? patch.language,
      },
    })
    setUser(data.user)
    if (data.user?.language) setLanguage(data.user.language)
    return data.user
  }, [setLanguage])

  const addDiagnosis = useCallback(async (entry) => {
    if (!user) return false
    const data = await apiRequest('/api/diagnoses', {
      method: 'POST',
      body: {
        crop_id: entry.crop_id,
        crop: entry.crop,
        disease_id: entry.disease_id ?? null,
        result: entry.result,
        is_healthy: entry.is_healthy,
        confidence: entry.confidence,
        symptom_summary: entry.summary,
        photo_thumb: entry.photoThumb || null,
      },
    })
    if (data.diagnosis) {
      setDiagnoses((current) => [data.diagnosis, ...current])
    }
    return true
  }, [user])

  const deleteDiagnosis = useCallback(async (id) => {
    if (!user) return
    await apiRequest(`/api/diagnoses/${encodeURIComponent(id)}`, { method: 'DELETE' })
    setDiagnoses((current) => current.filter((item) => String(item.id) !== String(id)))
  }, [user])

  const recordMessage = useCallback(async ({ id, title, message }) => {
    setConversations((current) => {
      const exists = current.some((item) => item.id === id)
      return exists
        ? current.map((item) => (item.id === id ? { ...item, messages: [...item.messages, message], updatedAt: Date.now() } : item))
        : [{ id, title, updatedAt: Date.now(), messages: [message] }, ...current]
    })
  }, [])

  const deleteConversation = useCallback(async (id) => {
    setConversations((current) => current.filter((item) => item.id !== id))
  }, [])

  const logAiError = useCallback(() => {
    // AI errors are recorded automatically on the backend in analysis_logs.
  }, [])

  const session = useMemo(() => (user ? { user } : null), [user])
  const userName = user?.name || (guest ? 'Guest' : '')

  const value = useMemo(() => ({
    session,
    profile: user,
    profileLoaded: !authLoading && Boolean(user),
    authLoading,
    guest,
    isAdmin: user?.role === 'admin',
    userName,
    language,
    setLanguage,
    t,
    supportedCrops,
    conversations,
    diagnoses,
    diagnosesLoading,
    lastResult,
    setLastResult,
    aiReady,
    setupIssue: '',
    adoptSession,
    continueAsGuest,
    signOut,
    saveProfile,
    addDiagnosis,
    deleteDiagnosis,
    recordMessage,
    deleteConversation,
    logAiError,
  }), [
    session, user, authLoading, guest, userName, language, setLanguage, t, supportedCrops,
    conversations, diagnoses, diagnosesLoading, lastResult, setLastResult, aiReady,
    adoptSession, continueAsGuest, signOut, saveProfile, addDiagnosis, deleteDiagnosis,
    recordMessage, deleteConversation, logAiError,
  ])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
