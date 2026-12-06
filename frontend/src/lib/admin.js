import { apiRequest } from './api.js'

export async function fetchAdminOverview() {
  const [stats, usersData] = await Promise.all([
    apiRequest('/api/admin/stats'),
    apiRequest('/api/admin/users?limit=100'),
  ])

  return {
    users: usersData.users ?? [],
    counts: {
      users: stats.total_users ?? 0,
      diagnoses: stats.total_diagnoses ?? 0,
      thisWeek: stats.analyses_this_week ?? 0,
      aiErrors: stats.ai_errors_this_week ?? 0,
    },
    weeks: stats.weekly_analyses ?? [],
    crops: stats.top_crops ?? [],
  }
}

export async function setUserActive(userId, isActive) {
  const data = await apiRequest(`/api/admin/users/${encodeURIComponent(userId)}/status`, {
    method: 'PATCH',
    body: { is_active: Boolean(isActive) },
  })
  return data.user
}

export async function fetchKnowledge(category) {
  if (category === 'Crops') {
    const data = await apiRequest('/api/admin/crops')
    return data.crops ?? []
  }
  if (category === 'Diseases') {
    const data = await apiRequest('/api/admin/diseases')
    return data.diseases ?? []
  }
  const data = await apiRequest('/api/admin/care-tips')
  return data.care_tips ?? []
}

export async function saveKnowledge(category, payload) {
  if (category === 'Crops') {
    const body = {
      name_en: payload.name_en,
      name_bn: payload.name_bn,
      is_active: Boolean(payload.is_active),
    }
    if (payload.id) {
      const data = await apiRequest(`/api/admin/crops/${encodeURIComponent(payload.id)}`, { method: 'PUT', body })
      return data.crop
    }
    const data = await apiRequest('/api/admin/crops', { method: 'POST', body })
    return data.crop
  }

  if (category === 'Diseases') {
    const body = {
      crop_id: Number(payload.crop_id),
      name_en: payload.name_en,
      name_bn: payload.name_bn,
      symptoms_en: payload.symptoms_en,
      symptoms_bn: payload.symptoms_bn,
      is_active: Boolean(payload.is_active),
    }
    if (payload.id) {
      const data = await apiRequest(`/api/admin/diseases/${encodeURIComponent(payload.id)}`, { method: 'PUT', body })
      return data.disease
    }
    const data = await apiRequest('/api/admin/diseases', { method: 'POST', body })
    return data.disease
  }

  const body = {
    crop_id: Number(payload.crop_id),
    disease_id: payload.disease_id ? Number(payload.disease_id) : null,
    tip_type: payload.tip_type,
    content_en: payload.content_en,
    content_bn: payload.content_bn,
  }
  if (payload.id) {
    const data = await apiRequest(`/api/admin/care-tips/${encodeURIComponent(payload.id)}`, { method: 'PUT', body })
    return data.care_tip
  }
  const data = await apiRequest('/api/admin/care-tips', { method: 'POST', body })
  return data.care_tip
}

export async function deleteKnowledge(category, id) {
  const path = category === 'Crops'
    ? `/api/admin/crops/${encodeURIComponent(id)}`
    : category === 'Diseases'
      ? `/api/admin/diseases/${encodeURIComponent(id)}`
      : `/api/admin/care-tips/${encodeURIComponent(id)}`
  return apiRequest(path, { method: 'DELETE' })
}

export const knowledgeCategories = ['Crops', 'Diseases', 'Care Tips']
