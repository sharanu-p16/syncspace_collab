import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Check,
  Copy,
  KeyRound,
  LogOut,
  Plus,
  RefreshCw,
  Users,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabaseClient'
import {
  formatRole,
  formatShortDate,
  getInitials,
  normaliseInviteCode,
} from '../lib/workspaceHelpers'
import {
  ModalShell,
  RoleBadge,
  SyncSpaceMark,
} from '../components/ui/WorkspaceUI'

async function queryUserWorkspaces(userId) {
  if (!supabase || !userId) {
    return { items: [], error: '' }
  }

  try {
    const { data: memberships, error: memberError } = await supabase
      .from('workspace_members')
      .select(
        'role, joined_at, workspace:workspaces(id, name, description, invite_code, created_by, created_at)',
      )
      .eq('user_id', userId)
      .order('joined_at', { ascending: false })

    if (memberError) {
      return {
        items: [],
        error: memberError.message || 'Unable to load your workspaces.',
      }
    }

    const validMemberships = (memberships || []).filter((m) => m.workspace)
    const wsIds = validMemberships.map((m) => m.workspace.id)

    const countByWorkspaceId = {}
    if (wsIds.length > 0) {
      const { data: memberRows } = await supabase
        .from('workspace_members')
        .select('workspace_id')
        .in('workspace_id', wsIds)

      ;(memberRows || []).forEach((row) => {
        countByWorkspaceId[row.workspace_id] =
          (countByWorkspaceId[row.workspace_id] || 0) + 1
      })
    }

    const items = validMemberships.map((m) => ({
      id: m.workspace.id,
      name: m.workspace.name,
      description:
        m.workspace.description ||
        'Shared team workspace for real-time channels, Kanban tasks, and files.',
      inviteCode: m.workspace.invite_code || '',
      role: formatRole(m.role),
      joinedAt: m.joined_at,
      memberCount: countByWorkspaceId[m.workspace.id] || 1,
    }))

    return { items, error: '' }
  } catch {
    return {
      items: [],
      error: 'Unable to load your workspaces. Please try again.',
    }
  }
}

export default function WorkspaceHubPage() {
  const { user, profile, signOut } = useAuth()
  const navigate = useNavigate()

  const userId = user?.id
  const [workspaces, setWorkspaces] = useState([])
  const [loadingWorkspaces, setLoadingWorkspaces] = useState(true)
  const [fetchError, setFetchError] = useState('')
  const [copiedId, setCopiedId] = useState(null)

  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newName, setNewName] = useState('')
  const [newDescription, setNewDescription] = useState('')
  const [createError, setCreateError] = useState('')
  const [creating, setCreating] = useState(false)

  const [showJoinModal, setShowJoinModal] = useState(false)
  const [inviteInput, setInviteInput] = useState('')
  const [joinError, setJoinError] = useState('')
  const [joining, setJoining] = useState(false)

  const displayName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    (user?.email ? user.email.split('@')[0] : 'Workspace Member')
  const displayEmail = profile?.email || user?.email || ''
  const initials = getInitials(displayName, displayEmail)

  const fetchWorkspaces = async () => {
    setLoadingWorkspaces(true)
    setFetchError('')
    const { items, error } = await queryUserWorkspaces(userId)
    setWorkspaces(items)
    setFetchError(error)
    setLoadingWorkspaces(false)
    return items
  }

  useEffect(() => {
    let active = true
    queryUserWorkspaces(userId).then(({ items, error }) => {
      if (!active) return
      setWorkspaces(items)
      setFetchError(error)
      setLoadingWorkspaces(false)
    })
    return () => {
      active = false
    }
  }, [userId])

  const handleLogOut = async () => {
    await signOut()
    navigate('/', { replace: true })
  }

  const handleCopyCode = async (wsId, code) => {
    if (!code) return
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      // Ignore clipboard unavailability in restricted environments
    }
    setCopiedId(wsId)
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === wsId ? null : prev))
    }, 1800)
  }

  const handleCreateWorkspace = async (event) => {
    event.preventDefault()
    setCreateError('')

    const trimmedName = newName.trim()
    const trimmedDesc = newDescription.trim()

    if (!trimmedName) {
      setCreateError('Please enter a workspace name.')
      return
    }
    if (!supabase) {
      setCreateError('Supabase client is not configured.')
      return
    }

    setCreating(true)
    try {
      const { error } = await supabase.rpc('create_workspace_with_defaults', {
        ws_name: trimmedName,
        ws_desc: trimmedDesc,
      })

      if (error) {
        setCreateError(error.message || 'Unable to create workspace.')
        return
      }

      await fetchWorkspaces()
      setNewName('')
      setNewDescription('')
      setShowCreateModal(false)
    } catch {
      setCreateError('Unable to create workspace right now. Please try again.')
    } finally {
      setCreating(false)
    }
  }

  const handleJoinWorkspace = async (event) => {
    event.preventDefault()
    setJoinError('')

    const formattedCode = normaliseInviteCode(inviteInput)
    if (!formattedCode) {
      setJoinError('Please enter a workspace invite code.')
      return
    }
    if (!supabase) {
      setJoinError('Supabase client is not configured.')
      return
    }

    setJoining(true)
    try {
      const { data, error } = await supabase.rpc('join_workspace_by_code', {
        code_input: formattedCode,
      })

      if (error) {
        setJoinError(error.message || 'Invalid workspace invite code.')
        return
      }

      const refreshed = await fetchWorkspaces()

      let joinedWorkspaceId =
        typeof data === 'string'
          ? data
          : Array.isArray(data)
            ? data[0]?.workspace_id || data[0]?.id || data[0]
            : data?.workspace_id || data?.id

      if (!joinedWorkspaceId) {
        const matched = refreshed.find(
          (ws) => ws.inviteCode.toUpperCase() === formattedCode,
        )
        joinedWorkspaceId = matched?.id
      }

      setInviteInput('')
      setShowJoinModal(false)

      if (joinedWorkspaceId) {
        navigate(`/workspace/${joinedWorkspaceId}`)
      }
    } catch {
      setJoinError('Invalid workspace invite code.')
    } finally {
      setJoining(false)
    }
  }

  return (
    <div className="min-h-screen bg-[var(--td-frame)] p-[clamp(8px,2.4vw,28px)] flex flex-col">
      <div className="flex-1 bg-[var(--td-page)] text-[var(--td-ink)] flex flex-col">
        {/* Top Editorial SaaS Navbar */}
        <header className="sticky top-0 z-20 bg-[var(--td-page)] border-b border-[color:var(--td-line2)]">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 font-semibold text-[17px] tracking-tight text-[var(--td-ink)]"
            >
              <SyncSpaceMark />
              <span>SyncSpace</span>
            </Link>

            <div className="flex items-center gap-3 sm:gap-5">
              <div className="hidden sm:inline-flex items-center gap-2.5 px-3 py-1.5 bg-[var(--td-card)] border border-[color:var(--td-line2)]">
                <span className="h-6 w-6 rounded-[3px] bg-[var(--td-box)] text-[var(--td-box-ink)] text-[10px] font-semibold flex items-center justify-center">
                  {initials}
                </span>
                <div className="text-xs leading-tight">
                  <p className="font-medium text-[var(--td-ink)]">
                    {displayName}
                  </p>
                  <p className="text-[11px] text-[var(--td-mute)]">
                    {displayEmail}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogOut}
                className="td-mono-label inline-flex items-center gap-1.5 px-3 py-2 border border-[color:var(--td-line2)] bg-[var(--td-card)] text-[var(--td-mute)] hover:text-[var(--td-ink)] hover:border-[var(--td-ink)] transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-10 sm:py-12">
          {/* Header & Primary Actions */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[color:var(--td-line2)]">
            <div>
              <p className="td-mono-label text-[var(--td-mute)]">
                01 / Workspace Hub
              </p>
              <h1 className="mt-2 text-3xl sm:text-4xl font-medium tracking-tight text-[var(--td-ink)]">
                Organise your team workspaces.
              </h1>
              <p className="mt-2 text-sm sm:text-base text-[var(--td-mute)] max-w-2xl">
                Select an active workspace to enter real-time channels, Kanban
                boards, and shared files, or create a new space for your team.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setJoinError('')
                  setShowJoinModal(true)
                }}
                className="inline-flex items-center gap-2 h-10 px-4 bg-[var(--td-card)] border border-[color:var(--td-line2)] text-[var(--td-ink)] hover:border-[var(--td-ink)] td-mono-label transition-colors"
              >
                <KeyRound className="h-3.5 w-3.5 text-[var(--td-mute)]" />
                Join Workspace
              </button>

              <button
                type="button"
                onClick={() => {
                  setCreateError('')
                  setShowCreateModal(true)
                }}
                className="inline-flex items-stretch h-10 td-mono-label text-white group"
              >
                <span className="flex items-center gap-2 px-4 bg-[var(--td-red)] group-hover:bg-[var(--td-red-ink)] transition-colors">
                  <Plus className="h-3.5 w-3.5" />
                  Create Workspace
                </span>
                <span className="flex items-center justify-center w-10 bg-[var(--td-box)] text-[var(--td-box-ink)]">
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </button>
            </div>
          </div>

          {/* Fetch Error State */}
          {fetchError && (
            <div
              role="alert"
              className="mt-8 p-4 border border-[color:var(--td-red)] bg-[var(--td-peach)]/40 text-xs text-[var(--td-red-ink)] flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{fetchError}</span>
              </div>
              <button
                type="button"
                onClick={fetchWorkspaces}
                className="td-mono-label inline-flex items-center gap-1.5 px-3 py-1.5 border border-[color:var(--td-red)] bg-[var(--td-card)] text-[var(--td-ink)]"
              >
                <RefreshCw className="h-3 w-3" />
                Retry
              </button>
            </div>
          )}

          {/* Workspaces Content */}
          {loadingWorkspaces ? (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className="bg-[var(--td-card)] border border-[color:var(--td-line2)] p-6 space-y-4"
                >
                  <div className="h-4 w-20 bg-[var(--td-line)]" />
                  <div className="h-6 w-2/3 bg-[var(--td-line)]" />
                  <div className="h-10 w-full bg-[var(--td-line)]" />
                  <div className="h-10 w-full bg-[var(--td-line)]" />
                </div>
              ))}
            </div>
          ) : workspaces.length === 0 ? (
            <div className="mt-10 bg-[var(--td-card)] border border-[color:var(--td-line2)] p-10 text-center max-w-2xl mx-auto">
              <p className="td-mono-label text-[var(--td-mute)]">
                No Workspaces Yet
              </p>
              <h2 className="mt-2 text-xl font-medium text-[var(--td-ink)]">
                Create your first workspace or join via invite code.
              </h2>
              <p className="mt-2 text-sm text-[var(--td-mute)] max-w-md mx-auto">
                Start a dedicated space for your team with default channels, or
                paste an existing invite code from your Workspace Owner or
                Admin.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setCreateError('')
                    setShowCreateModal(true)
                  }}
                  className="px-5 py-2.5 bg-[var(--td-red)] hover:bg-[var(--td-red-ink)] text-white td-mono-label text-xs transition-colors"
                >
                  Create Workspace
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setJoinError('')
                    setShowJoinModal(true)
                  }}
                  className="px-5 py-2.5 bg-[var(--td-page)] border border-[color:var(--td-line2)] hover:border-[var(--td-ink)] text-[var(--td-ink)] td-mono-label text-xs transition-colors"
                >
                  Join via Code
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {workspaces.map((ws) => {
                const isCopied = copiedId === ws.id
                return (
                  <article
                    key={ws.id}
                    className="bg-[var(--td-card)] border border-[color:var(--td-line2)] flex flex-col justify-between transition-colors hover:border-[var(--td-ink)]"
                  >
                    <div>
                      <div className="px-5 py-3.5 border-b border-[color:var(--td-line)] flex items-center justify-between gap-2">
                        <RoleBadge role={ws.role} />

                        {ws.inviteCode && (
                          <button
                            type="button"
                            onClick={() => handleCopyCode(ws.id, ws.inviteCode)}
                            title="Copy invite code"
                            className="inline-flex items-center gap-1.5 td-mono-label text-[10px] px-2 py-0.5 bg-[var(--td-page)] border border-[color:var(--td-line2)] text-[var(--td-mute)] hover:text-[var(--td-ink)] hover:border-[var(--td-ink)] transition-colors"
                          >
                            <span>{ws.inviteCode}</span>
                            {isCopied ? (
                              <Check className="h-3 w-3 text-[var(--td-green)]" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        )}
                      </div>

                      <div className="p-5">
                        <h2 className="text-lg font-semibold tracking-tight text-[var(--td-ink)]">
                          {ws.name}
                        </h2>
                        <p className="mt-2 text-sm text-[var(--td-mute)] leading-relaxed">
                          {ws.description}
                        </p>

                        <div className="mt-5 pt-4 border-t border-[color:var(--td-line)] flex items-center justify-between text-xs text-[var(--td-mute)]">
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="h-3.5 w-3.5 text-[var(--td-soft)]" />
                            {ws.memberCount}{' '}
                            {ws.memberCount === 1 ? 'member' : 'members'}
                          </span>
                          <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                            <Calendar className="h-3.5 w-3.5 text-[var(--td-soft)]" />
                            {formatShortDate(ws.joinedAt)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="px-5 pb-5">
                      <Link
                        to={`/workspace/${ws.id}`}
                        className="inline-flex items-stretch w-full h-10 td-mono-label text-white group"
                      >
                        <span className="flex-1 flex items-center justify-center px-4 bg-[var(--td-box)] text-[var(--td-box-ink)] group-hover:bg-[var(--td-red)] group-hover:text-white transition-colors">
                          Open Workspace
                        </span>
                        <span className="flex items-center justify-center w-10 bg-[var(--td-red)] text-white">
                          <ArrowRight className="h-3.5 w-3.5" />
                        </span>
                      </Link>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </main>
      </div>

      {/* Create Workspace Modal */}
      {showCreateModal && (
        <ModalShell
          eyebrow="New Workspace"
          title="Create a team workspace"
          onClose={() => !creating && setShowCreateModal(false)}
        >
          <form onSubmit={handleCreateWorkspace} noValidate className="space-y-4">
            {createError && (
              <p
                role="alert"
                className="p-3 text-xs border border-[color:var(--td-red)] bg-[var(--td-peach)]/40 text-[var(--td-red-ink)]"
              >
                {createError}
              </p>
            )}

            <div>
              <label
                htmlFor="ws-name"
                className="td-mono-label block text-[var(--td-mute)] mb-1.5"
              >
                Workspace Name
              </label>
              <input
                id="ws-name"
                type="text"
                required
                disabled={creating}
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value)
                  if (createError) setCreateError('')
                }}
                placeholder="e.g. Platform Operations"
                className="w-full px-3.5 py-2.5 text-sm bg-[var(--td-page)]/50 border border-[color:var(--td-line2)] text-[var(--td-ink)] placeholder:text-[var(--td-soft)] focus:outline-none focus:border-[var(--td-red)] disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="ws-desc"
                className="td-mono-label block text-[var(--td-mute)] mb-1.5"
              >
                Description
              </label>
              <textarea
                id="ws-desc"
                rows={3}
                disabled={creating}
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Briefly describe your team's channels and deliverables."
                className="w-full px-3.5 py-2.5 text-sm bg-[var(--td-page)]/50 border border-[color:var(--td-line2)] text-[var(--td-ink)] placeholder:text-[var(--td-soft)] focus:outline-none focus:border-[var(--td-red)] resize-none disabled:opacity-60"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={creating}
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 text-xs td-mono-label border border-[color:var(--td-line2)] text-[var(--td-mute)] hover:text-[var(--td-ink)] disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-5 py-2 text-xs td-mono-label bg-[var(--td-red)] hover:bg-[var(--td-red-ink)] text-white transition-colors disabled:opacity-60"
              >
                {creating ? 'Creating...' : 'Create Workspace'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Join Workspace Modal */}
      {showJoinModal && (
        <ModalShell
          eyebrow="Invite Code"
          title="Join an existing workspace"
          onClose={() => !joining && setShowJoinModal(false)}
        >
          <form onSubmit={handleJoinWorkspace} noValidate className="space-y-4">
            {joinError && (
              <p
                role="alert"
                className="p-3 text-xs border border-[color:var(--td-red)] bg-[var(--td-peach)]/40 text-[var(--td-red-ink)]"
              >
                {joinError}
              </p>
            )}

            <div>
              <label
                htmlFor="ws-invite"
                className="td-mono-label block text-[var(--td-mute)] mb-1.5"
              >
                Workspace Invite Code
              </label>
              <input
                id="ws-invite"
                type="text"
                disabled={joining}
                value={inviteInput}
                onChange={(e) => {
                  setInviteInput(e.target.value)
                  if (joinError) setJoinError('')
                }}
                placeholder="SYNC-C9EC or C9EC"
                className="w-full px-3.5 py-2.5 text-sm font-mono uppercase bg-[var(--td-page)]/50 border border-[color:var(--td-line2)] text-[var(--td-ink)] placeholder:text-[var(--td-soft)] focus:outline-none focus:border-[var(--td-red)] disabled:opacity-60"
              />
              <p className="mt-2 text-xs text-[var(--td-mute)]">
                Hyphen optional — e.g.{' '}
                <span className="font-mono text-[var(--td-ink)]">
                  SYNC-C9EC
                </span>
                ,{' '}
                <span className="font-mono text-[var(--td-ink)]">
                  SYNCC9EC
                </span>
                , or{' '}
                <span className="font-mono text-[var(--td-ink)]">C9EC</span>.
              </p>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={joining}
                onClick={() => setShowJoinModal(false)}
                className="px-4 py-2 text-xs td-mono-label border border-[color:var(--td-line2)] text-[var(--td-mute)] hover:text-[var(--td-ink)] disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={joining}
                className="px-5 py-2 text-xs td-mono-label bg-[var(--td-red)] hover:bg-[var(--td-red-ink)] text-white transition-colors disabled:opacity-60"
              >
                {joining ? 'Joining...' : 'Join Workspace'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  )
}
