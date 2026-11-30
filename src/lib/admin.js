import { supabase, isMissingTableError } from './supabase.js'

function startOfWeek(offsetWeeks = 0) {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  const day = (date.getDay() + 6) % 7
  date.setDate(date.getDate() - day - offsetWeeks * 7)
  return date
}

function weekBuckets(diagnoses) {
  const buckets = []
  for (let index = 7; index >= 0; index -= 1) {
    const start = startOfWeek(index)
    const end = new Date(start)
    end.setDate(end.getDate() + 7)
    buckets.push({
      label: `W${8 - index}`,
      count: diagnoses.filter((item) => {
        const created = new Date(item.created_at)
        return created >= start && created < end
      }).length,
    })
  }
  return buckets
}

function cropCounts(diagnoses) {
  const counts = new Map()
  for (const item of diagnoses) {
    const crop = item.crop || 'Unknown'
    counts.set(crop, (counts.get(crop) ?? 0) + 1)
  }
  const rows = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
  const max = rows[0]?.[1] ?? 1
  return rows.map(([crop, count]) => ({ crop, count, percent: Math.round((count / max) * 100) }))
}

export async function fetchAdminOverview() {
  if (!supabase) throw new Error('Supabase is not configured.')
  const weekStart = startOfWeek(0)
  const [usersResult, diagnosesResult, errorsResult] = await Promise.all([
    supabase.from('profiles').select('id,email,full_name,role,active,created_at').order('created_at', { ascending: false }),
    supabase.from('diagnoses').select('id,user_id,crop,result,confidence,created_at').order('created_at', { ascending: false }).limit(3000),
    supabase.from('ai_errors').select('id,created_at').gte('created_at', weekStart.toISOString()),
  ])

  const firstError = usersResult.error || diagnosesResult.error || errorsResult.error
  if (firstError && !isMissingTableError(firstError)) throw firstError

  const users = usersResult.error ? [] : (usersResult.data ?? [])
  const diagnoses = diagnosesResult.error ? [] : (diagnosesResult.data ?? [])
  const errors = errorsResult.error ? [] : (errorsResult.data ?? [])
  const thisWeek = diagnoses.filter((item) => new Date(item.created_at) >= weekStart).length

  return {
    users,
    diagnoses,
    counts: {
      users: users.length,
      diagnoses: diagnoses.length,
      thisWeek,
      aiErrors: errors.length,
    },
    weeks: weekBuckets(diagnoses),
    crops: cropCounts(diagnoses),
    missingTables: Boolean(usersResult.error && isMissingTableError(usersResult.error)),
  }
}

export async function setUserActive(userId, active) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.from('profiles').update({ active }).eq('id', userId)
  if (error) throw error
}

export async function fetchKnowledge(category) {
  if (!supabase) return []
  const { data, error } = await supabase
    .from('knowledge_base')
    .select('*')
    .eq('category', category)
    .order('created_at', { ascending: false })
  if (error) {
    if (isMissingTableError(error)) return []
    throw error
  }
  return data ?? []
}

export async function saveKnowledge(entry) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const payload = {
    category: entry.category,
    crop: entry.crop || null,
    title: entry.title,
    name_bn: entry.name_bn || null,
    description: entry.description || null,
    published: Boolean(entry.published),
  }
  if (entry.id) {
    const { error } = await supabase.from('knowledge_base').update(payload).eq('id', entry.id)
    if (error) throw error
    return entry.id
  }
  const { data, error } = await supabase.from('knowledge_base').insert(payload).select('id').single()
  if (error) throw error
  return data.id
}

export async function deleteKnowledge(id) {
  if (!supabase) throw new Error('Supabase is not configured.')
  const { error } = await supabase.from('knowledge_base').delete().eq('id', id)
  if (error) throw error
}

export const knowledgeCategories = ['Crops', 'Diseases', 'Care Tips']
