export function normaliseRole(role) {
  const lower = String(role || 'member').trim().toLowerCase()
  if (lower === 'owner') return 'owner'
  if (lower === 'admin') return 'admin'
  return 'member'
}

export function formatRole(role) {
  const lower = normaliseRole(role)
  if (lower === 'owner') return 'Owner'
  if (lower === 'admin') return 'Admin'
  return 'Member'
}

export function cleanChannelName(name) {
  return String(name || '').trim().replace(/^#+/, '')
}

export function sanitiseChannelSlug(input) {
  return cleanChannelName(input)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function sanitiseFileName(fileName) {
  const cleaned = String(fileName || 'file')
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
  return cleaned || 'file'
}

export function normaliseInviteCode(rawInput) {
  const clean = String(rawInput || '')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
  if (!clean) return ''
  const withPrefix = clean.length === 4 ? `SYNC${clean}` : clean
  if (withPrefix.startsWith('SYNC') && withPrefix.length > 4) {
    return `SYNC-${withPrefix.slice(4)}`
  }
  return withPrefix
}

export function getInitials(name, fallbackEmail = '') {
  const cleaned = String(name || '').trim()
  if (cleaned) {
    const parts = cleaned.split(/\s+/).filter(Boolean)
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    }
    return cleaned.slice(0, 2).toUpperCase()
  }
  const emailName = String(fallbackEmail || '').split('@')[0]
  return emailName ? emailName.slice(0, 2).toUpperCase() : 'SS'
}

export function formatShortDate(dateValue) {
  if (!dateValue) return 'Recently'
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return String(dateValue)
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export function formatTimeLabel(dateValue) {
  if (!dateValue) return 'Just now'
  const date = new Date(dateValue)
  if (Number.isNaN(date.getTime())) return String(dateValue)
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatFileSize(bytes) {
  const value = Number(bytes || 0)
  if (value < 1024) return `${value} B`
  if (value < 1024 * 1024) return `${Math.round(value / 1024)} KB`
  return `${(value / (1024 * 1024)).toFixed(1)} MB`
}

export async function leaveWorkspaceMembership(
  supabaseClient,
  workspaceId,
  userId,
) {
  return supabaseClient
    .from('workspace_members')
    .delete()
    .eq('workspace_id', workspaceId)
    .eq('user_id', userId)
}
