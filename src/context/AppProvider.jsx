import { useCallback, useEffect, useMemo, useState } from 'react'
import { AppContext } from './app-context.js'
import { supabase, isMissingTableError } from '../lib/supabase.js'
import { checkAiHealth } from '../lib/ai.js'
import { translate } from '../lib/i18n.js'

const GUEST_KEY = 'smartagri-guest'
const LANGUAGE_KEY = 'smartagri-language'
const LAST_RESULT_KEY = 'smartagri-last-result'
const setupIssueMessage = 'The Supabase tables are not created yet. Run supabase/schema.sql in the Supabase SQL editor to enable saving.'

const conversationsKey = (userId) => `smartagri-conversations:${userId}`
const diagnosesKey = (userId) => `smartagri-diagnoses:${userId}`

function readLocal(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

function writeLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Ignore quota errors.
  }
}

function readLastResult() {
  try {
    return JSON.parse(sessionStorage.getItem(LAST_RESULT_KEY) ?? 'null')
  } catch {
    return null
  }
}

function mapConversation(row) {
  const messages = [...(row.messages ?? [])]
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
    .map((message) => ({
      id: message.id,
      role: message.role,
      text: message.content,
      photoName: message.photo_name ?? '',
      createdAt: new Date(message.created_at).getTime(),
    }))
  return {
    id: row.id,
    title: row.title,
    updatedAt: new Date(row.updated_at).getTime(),
    messages,
  }
}

export default function AppProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [profileFor, setProfileFor] = useState(null)
  const [authLoading, setAuthLoading] = useState(Boolean(supabase))
  const [guest, setGuest] = useState(() => localStorage.getItem(GUEST_KEY) === '1')
  const [language, setLanguageState] = useState(() => localStorage.getItem(LANGUAGE_KEY) || 'English')
  const [conversations, setConversations] = useState([])
  const [diagnoses, setDiagnoses] = useState([])
  const [diagnosesLoading, setDiagnosesLoading] = useState(false)
  const [lastResult, setLastResultState] = useState(readLastResult)
  const [aiReady, setAiReady] = useState(false)
  const [setupIssue, setSetupIssue] = useState('')

  const userId = session?.user?.id ?? null
  const ownerId = userId
  const profileLoaded = Boolean(userId) && profileFor === userId

  useEffect(() => {
    if (!supabase) return
    let active = true
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      setAuthLoading(false)
      if (data.session) {
        localStorage.removeItem(GUEST_KEY)
        setGuest(false)
      }
    })
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession)
      if (nextSession) {
        localStorage.removeItem(GUEST_KEY)
        setGuest(false)
      }
      if (event === 'SIGNED_OUT') {
        setProfile(null)
        setProfileFor(null)
        setConversations([])
        setDiagnoses([])
        setLastResultState(null)
      }
    })
    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    let active = true
    checkAiHealth().then((ready) => {
      if (active) setAiReady(ready)
    })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!userId || !supabase) return
    let active = true
    async function loadProfile() {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle()
      if (!active) return
      if (data) {
        setProfile(data)
        setProfileFor(userId)
        if (data.language) setLanguageState(data.language === 'Bangla' ? 'Bangla' : 'English')
        return
      }
      if (error && isMissingTableError(error)) setSetupIssue(setupIssueMessage)
      const meta = session?.user?.user_metadata ?? {}
      const fallback = {
        id: userId,
        email: session?.user?.email ?? '',
        full_name: meta.full_name || meta.name || session?.user?.email?.split('@')[0] || '',
        avatar_url: meta.avatar_url || '',
        language: meta.language === 'Bangla' ? 'Bangla' : 'English',
      }
      const { data: created } = await supabase
        .from('profiles')
        .upsert(fallback, { onConflict: 'id', ignoreDuplicates: true })
        .select()
        .maybeSingle()
      if (!active) return
      const merged = created ?? fallback
      setProfile(merged)
      setProfileFor(userId)
      if (merged.language) setLanguageState(merged.language === 'Bangla' ? 'Bangla' : 'English')
    }
    loadProfile()
    return () => {
      active = false
    }
  }, [userId, session])

  useEffect(() => {
    let active = true
    async function loadConversations() {
      if (!ownerId || !supabase) {
        if (active) setConversations([])
        return
      }
      const { data, error } = await supabase
        .from('conversations')
        .select('id,title,updated_at,messages(id,role,content,photo_name,created_at)')
        .eq('user_id', ownerId)
        .order('updated_at', { ascending: false })
      if (!active) return
      if (error) {
        if (isMissingTableError(error)) setSetupIssue(setupIssueMessage)
        setConversations(readLocal(conversationsKey(ownerId)))
        return
      }
      setConversations((data ?? []).map(mapConversation))
    }
    loadConversations()
    return () => {
      active = false
    }
  }, [ownerId])

  useEffect(() => {
    let active = true
    async function loadDiagnoses() {
      if (!ownerId || !supabase) {
        if (active) {
          setDiagnoses([])
          setDiagnosesLoading(false)
        }
        return
      }
      if (active) setDiagnosesLoading(true)
      const { data, error } = await supabase
        .from('diagnoses')
        .select('*')
        .eq('user_id', ownerId)
        .order('created_at', { ascending: false })
        .limit(100)
      if (!active) return
      if (error) {
        setDiagnoses(readLocal(diagnosesKey(ownerId)))
        setDiagnosesLoading(false)
        return
      }
      setDiagnoses(data ?? [])
      setDiagnosesLoading(false)
    }
    loadDiagnoses()
    return () => {
      active = false
    }
  }, [ownerId])

  const setLanguage = useCallback((next) => {
    const value = next === 'Bangla' ? 'Bangla' : 'English'
    setLanguageState(value)
    localStorage.setItem(LANGUAGE_KEY, value)
  }, [])

  const t = useCallback((key) => translate(language, key), [language])

  const adoptSession = useCallback((nextSession) => {
    setSession(nextSession)
    setAuthLoading(false)
    if (nextSession) {
      localStorage.removeItem(GUEST_KEY)
      setGuest(false)
    }
  }, [])

  const continueAsGuest = useCallback(() => {
    localStorage.setItem(GUEST_KEY, '1')
    setGuest(true)
    setConversations([])
    setDiagnoses([])
    setLastResultState(null)
    try { sessionStorage.removeItem(LAST_RESULT_KEY) } catch { /* ignore */ }
  }, [])

  const signOut = useCallback(async () => {
    try {
      if (supabase) await supabase.auth.signOut()
    } catch {
      // Ignore network errors while signing out.
    }
    setProfile(null)
    setProfileFor(null)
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
    if (!supabase || !userId) throw new Error('Sign in again to save your profile.')
    const { data, error } = await supabase
      .from('profiles')
      .update(patch)
      .eq('id', userId)
      .select()
      .maybeSingle()
    if (error) throw error
    setProfile((current) => ({ ...(current ?? {}), ...patch, ...(data ?? {}) }))
    if (patch.language) setLanguage(patch.language)
  }, [userId, setLanguage])

  // Guests keep nothing: a diagnosis is only stored for a signed-in farmer.
  const addDiagnosis = useCallback(async (entry) => {
    if (!ownerId || !supabase) return false
    const stored = { ...entry, user_id: ownerId }
    setDiagnoses((current) => {
      const next = [stored, ...current.filter((item) => item.id !== stored.id)].slice(0, 100)
      writeLocal(diagnosesKey(ownerId), next)
      return next
    })
    const { error } = await supabase.from('diagnoses').insert({
      id: stored.id,
      user_id: ownerId,
      crop: stored.crop,
      result: stored.result,
      confidence: stored.confidence,
      summary: stored.summary,
      see: stored.see ?? [],
      actions: stored.actions ?? [],
      photo_name: stored.photoName || null,
      photo_thumb: stored.photoThumb || null,
      created_at: stored.created_at,
    })
    if (error && isMissingTableError(error)) setSetupIssue(setupIssueMessage)
    return true
  }, [ownerId])

  const deleteDiagnosis = useCallback(async (id) => {
    if (!ownerId) return
    setDiagnoses((current) => {
      const next = current.filter((item) => item.id !== id)
      writeLocal(diagnosesKey(ownerId), next)
      return next
    })
    if (supabase) {
      const { error } = await supabase.from('diagnoses').delete().eq('id', id)
      if (error && isMissingTableError(error)) setSetupIssue(setupIssueMessage)
    }
  }, [ownerId])

  const recordMessage = useCallback(async ({ id, title, context, message, isNew }) => {
    setConversations((current) => {
      const exists = current.some((item) => item.id === id)
      const next = exists
        ? current.map((item) => (item.id === id ? { ...item, messages: [...item.messages, message], updatedAt: Date.now() } : item))
        : [{ id, title, updatedAt: Date.now(), messages: [message] }, ...current]
      if (ownerId) writeLocal(conversationsKey(ownerId), next)
      return next
    })
    if (!ownerId || !supabase || setupIssue) return
    try {
      if (isNew) {
        const { error } = await supabase.from('conversations').insert({ id, user_id: ownerId, title, ...context })
        if (error) throw error
      }
      const { error: messageError } = await supabase.from('messages').insert({
        id: message.id,
        conversation_id: id,
        role: message.role,
        content: message.text,
        photo_name: message.photoName || null,
      })
      if (messageError) throw messageError
      await supabase.from('conversations').update({ updated_at: new Date().toISOString() }).eq('id', id)
    } catch (error) {
      if (isMissingTableError(error)) setSetupIssue(setupIssueMessage)
    }
  }, [ownerId, setupIssue])

  const deleteConversation = useCallback(async (id) => {
    setConversations((current) => {
      const next = current.filter((item) => item.id !== id)
      if (ownerId) writeLocal(conversationsKey(ownerId), next)
      return next
    })
    if (ownerId && supabase && !setupIssue) {
      const { error } = await supabase.from('conversations').delete().eq('id', id)
      if (error && isMissingTableError(error)) setSetupIssue(setupIssueMessage)
    }
  }, [ownerId, setupIssue])

  const logAiError = useCallback(async ({ crop, message }) => {
    if (!ownerId || !supabase) return
    try {
      await supabase.from('ai_errors').insert({ user_id: ownerId, crop, message: String(message).slice(0, 400) })
    } catch {
      // The error log is optional.
    }
  }, [ownerId])

  const userName = profile?.full_name
    || session?.user?.user_metadata?.full_name
    || session?.user?.email?.split('@')[0]
    || (guest ? 'Guest' : '')

  const value = useMemo(() => ({
    session,
    profile,
    profileLoaded,
    authLoading,
    guest,
    isAdmin: profile?.role === 'admin',
    userName,
    language,
    setLanguage,
    t,
    conversations,
    diagnoses,
    diagnosesLoading,
    lastResult,
    setLastResult,
    aiReady,
    setupIssue,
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
    session, profile, profileLoaded, authLoading, guest, userName, language, setLanguage, t,
    conversations, diagnoses, diagnosesLoading, lastResult, setLastResult, aiReady, setupIssue, adoptSession, continueAsGuest, signOut,
    saveProfile, addDiagnosis, deleteDiagnosis, recordMessage, deleteConversation, logAiError,
  ])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
