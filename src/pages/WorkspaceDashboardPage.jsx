import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  BarChart3,
  Check,
  Columns3,
  Copy,
  DoorOpen,
  FolderOpen,
  Hash,
  LogOut,
  Menu,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabaseClient'
import {
  cleanChannelName,
  getInitials,
  leaveWorkspaceMembership,
  normaliseRole,
  sanitiseChannelSlug,
} from '../lib/workspaceHelpers'
import {
  LeaveWorkspaceModal,
  ModalShell,
  RoleBadge,
  SyncSpaceMark,
} from '../components/ui/WorkspaceUI'
import ChatPanel from '../components/chat/ChatPanel'
import TaskBoard from '../components/tasks/TaskBoard'
import FileVault from '../components/files/FileVault'
import MembersPanel from '../components/members/MembersPanel'
import AnalyticsAIPanel from '../components/analytics/AnalyticsAIPanel'

const MODULE_ITEMS = [
  { key: 'board', label: 'Kanban Board', icon: Columns3 },
  { key: 'vault', label: 'File Vault', icon: FolderOpen },
  { key: 'members', label: 'Members & Roles', icon: Users },
  { key: 'analytics', label: 'Analytics & AI', icon: BarChart3 },
]

async function fetchWorkspaceMembers(
  workspaceId,
  userId,
  displayName,
  displayEmail,
) {
  const { data, error } = await supabase
    .from('workspace_members')
    .select(
      'id, user_id, role, joined_at, profile:profiles(id, full_name, email)',
    )
    .eq('workspace_id', workspaceId)
    .order('joined_at', { ascending: true })

  if (error) {
    return { members: [], error: error.message || '' }
  }

  const members = (data || []).map((row) => {
    const isSelf = row.user_id === userId
    const name =
      row.profile?.full_name?.trim() ||
      (isSelf ? displayName : 'Workspace Member')
    const email = row.profile?.email || (isSelf ? displayEmail : '')
    return {
      id: row.id,
      user_id: row.user_id,
      role: normaliseRole(row.role),
      joined_at: row.joined_at,
      name,
      email,
      initials: getInitials(name, email),
    }
  })

  return { members, error: '' }
}

export default function WorkspaceDashboardPage() {
  const { workspaceId } = useParams()
  const navigate = useNavigate()
  const { user, profile, signOut } = useAuth()

  const userId = user?.id
  const displayName =
    profile?.full_name ||
    user?.user_metadata?.full_name ||
    (user?.email ? user.email.split('@')[0] : 'Workspace Member')
  const displayEmail = profile?.email || user?.email || ''
  const displayInitials = getInitials(displayName, displayEmail)

  const currentUser = {
    id: userId || '',
    name: displayName,
    email: displayEmail,
    initials: displayInitials,
  }

  const [dashboard, setDashboard] = useState({
    loadedId: null,
    workspace: null,
    members: [],
    channels: [],
    tasks: [],
    files: [],
    error: '',
  })

  const [activeView, setActiveView] = useState('chat')
  const [selectedChannelId, setSelectedChannelId] = useState('')
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [copiedCode, setCopiedCode] = useState(false)
  const [sidebarError, setSidebarError] = useState('')

  const [showChannelModal, setShowChannelModal] = useState(false)
  const [channelNameInput, setChannelNameInput] = useState('')
  const [channelDescInput, setChannelDescInput] = useState('')
  const [channelError, setChannelError] = useState('')
  const [creatingChannel, setCreatingChannel] = useState(false)

  const [showLeaveModal, setShowLeaveModal] = useState(false)
  const [leavingWorkspace, setLeavingWorkspace] = useState(false)
  const [leaveError, setLeaveError] = useState('')

  useEffect(() => {
    if (!mobileDrawerOpen) return undefined
    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMobileDrawerOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileDrawerOpen])

  useEffect(() => {
    if (!supabase || !workspaceId || !userId) return undefined

    let active = true

    const loadAllWorkspaceData = async () => {
      try {
        const [wsRes, membersRes, channelsRes, tasksRes, filesRes] =
          await Promise.all([
            supabase
              .from('workspaces')
              .select('id, name, description, invite_code, created_by, created_at')
              .eq('id', workspaceId)
              .maybeSingle(),
            fetchWorkspaceMembers(
              workspaceId,
              userId,
              displayName,
              displayEmail,
            ),
            supabase
              .from('channels')
              .select('id, workspace_id, name, description, created_by, created_at')
              .eq('workspace_id', workspaceId)
              .order('created_at', { ascending: true }),
            supabase
              .from('tasks')
              .select(
                'id, workspace_id, title, description, status, priority, assigned_to, created_by, created_at',
              )
              .eq('workspace_id', workspaceId)
              .order('created_at', { ascending: false }),
            supabase
              .from('files')
              .select(
                'id, workspace_id, uploaded_by, file_name, file_size, mime_type, storage_path, created_at',
              )
              .eq('workspace_id', workspaceId)
              .order('created_at', { ascending: false }),
          ])

        if (!active) return

        if (wsRes.error || !wsRes.data) {
          setDashboard({
            loadedId: workspaceId,
            workspace: null,
            members: [],
            channels: [],
            tasks: [],
            files: [],
            error: wsRes.error?.message || '',
          })
          return
        }

        const firstError =
          membersRes.error ||
          channelsRes.error?.message ||
          tasksRes.error?.message ||
          filesRes.error?.message ||
          ''

        setDashboard({
          loadedId: workspaceId,
          workspace: wsRes.data,
          members: membersRes.members,
          channels: channelsRes.data || [],
          tasks: tasksRes.data || [],
          files: filesRes.data || [],
          error: firstError,
        })
      } catch {
        if (active) {
          setDashboard({
            loadedId: workspaceId,
            workspace: null,
            members: [],
            channels: [],
            tasks: [],
            files: [],
            error: 'Unable to load workspace.',
          })
        }
      }
    }

    loadAllWorkspaceData()

    const membersChannel = supabase
      .channel(`workspace-members-${workspaceId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'workspace_members',
          filter: `workspace_id=eq.${workspaceId}`,
        },
        async (payload) => {
          if (!active) return

          if (
            payload.eventType === 'DELETE' &&
            payload.old?.user_id === userId
          ) {
            navigate('/workspaces', { replace: true })
            return
          }

          const { members: updatedMembers, error } =
            await fetchWorkspaceMembers(
              workspaceId,
              userId,
              displayName,
              displayEmail,
            )

          if (!active || error) return
          setDashboard((prev) => ({
            ...prev,
            members: updatedMembers,
          }))
        },
      )
      .subscribe()

    return () => {
      active = false
      supabase.removeChannel(membersChannel)
    }
  }, [workspaceId, userId, displayName, displayEmail, navigate])

  const isLoading = Boolean(supabase && userId && dashboard.loadedId !== workspaceId)

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[var(--td-frame)] p-[clamp(8px,2.4vw,34px)] flex flex-col">
        <div className="flex-1 bg-[var(--td-page)] text-[var(--td-ink)] flex flex-col items-center justify-center p-6 text-center">
          <div className="bg-[var(--td-card)] border border-[color:var(--td-line2)] px-8 py-7 flex flex-col items-center gap-3">
            <SyncSpaceMark size={26} />
            <p className="td-mono-label text-[var(--td-mute)]">
              Loading Workspace...
            </p>
          </div>
        </div>
      </div>
    )
  }

  const workspace = dashboard.workspace
  const members = dashboard.members
  const channels = dashboard.channels
  const tasks = dashboard.tasks
  const files = dashboard.files

  const currentMember = members.find((m) => m.user_id === userId)

  if (!workspace || !currentMember) {
    return <Navigate to="/workspaces" replace />
  }

  const currentRole = normaliseRole(currentMember.role)
  const isAdminOrOwner = currentRole === 'owner' || currentRole === 'admin'

  const generalChannel =
    channels.find((ch) => cleanChannelName(ch.name).toLowerCase() === 'general') ||
    channels[0] ||
    null

  const activeChannel =
    channels.find((ch) => ch.id === selectedChannelId) || generalChannel

  const handleCopyInviteCode = async () => {
    if (!workspace.invite_code) return
    try {
      await navigator.clipboard.writeText(workspace.invite_code)
    } catch {
      // Ignore clipboard failure in restricted environments
    }
    setCopiedCode(true)
    window.setTimeout(() => setCopiedCode(false), 1800)
  }

  const handleCreateChannel = async (event) => {
    event.preventDefault()
    setChannelError('')

    const slug = sanitiseChannelSlug(channelNameInput)
    if (!slug) {
      setChannelError('Please enter a valid channel name (e.g. backend-ops).')
      return
    }
    if (
      channels.some((ch) => cleanChannelName(ch.name).toLowerCase() === slug)
    ) {
      setChannelError(`Channel #${slug} already exists.`)
      return
    }
    if (!supabase) {
      setChannelError('Supabase client is not configured.')
      return
    }

    setCreatingChannel(true)
    try {
      const { data, error } = await supabase
        .from('channels')
        .insert({
          workspace_id: workspaceId,
          name: slug,
          description:
            channelDescInput.trim() || `Team channel for #${slug} discussions.`,
          created_by: userId,
        })
        .select('id, workspace_id, name, description, created_by, created_at')
        .single()

      if (error) {
        setChannelError(error.message || 'Unable to create channel.')
        return
      }

      if (data) {
        setDashboard((prev) => ({
          ...prev,
          channels: [...prev.channels, data],
        }))
        setSelectedChannelId(data.id)
        setActiveView('chat')
      }

      setChannelNameInput('')
      setChannelDescInput('')
      setShowChannelModal(false)
      setMobileDrawerOpen(false)
    } catch {
      setChannelError('Unable to create channel right now.')
    } finally {
      setCreatingChannel(false)
    }
  }

  const handleDeleteChannel = async (channelId) => {
    const target = channels.find((ch) => ch.id === channelId)
    if (
      !target ||
      cleanChannelName(target.name).toLowerCase() === 'general' ||
      !supabase
    ) {
      return
    }

    setSidebarError('')
    try {
      const { error } = await supabase
        .from('channels')
        .delete()
        .eq('id', channelId)

      if (error) {
        setSidebarError(error.message || 'Unable to delete channel.')
        return
      }

      const remaining = channels.filter((ch) => ch.id !== channelId)
      setDashboard((prev) => ({
        ...prev,
        channels: remaining,
      }))

      if (activeChannel?.id === channelId) {
        const fallbackGeneral =
          remaining.find(
            (ch) => cleanChannelName(ch.name).toLowerCase() === 'general',
          ) || remaining[0]
        setSelectedChannelId(fallbackGeneral?.id || '')
      }
    } catch {
      setSidebarError('Unable to delete channel right now.')
    }
  }

  const handleTasksChange = (updater) => {
    setDashboard((prev) => ({
      ...prev,
      tasks: updater(prev.tasks),
    }))
  }

  const handleFilesChange = (updater) => {
    setDashboard((prev) => ({
      ...prev,
      files: updater(prev.files),
    }))
  }

  const handleMembersChange = (updater) => {
    setDashboard((prev) => ({
      ...prev,
      members: updater(prev.members),
    }))
  }

  const handleSignOut = async () => {
    await signOut()
    navigate('/', { replace: true })
  }

  const handleConfirmLeaveWorkspace = async () => {
    if (!supabase || !userId) return
    setLeaveError('')
    setLeavingWorkspace(true)
    try {
      const { error } = await leaveWorkspaceMembership(
        supabase,
        workspace.id,
        userId,
      )
      if (error) {
        setLeaveError(error.message || 'Unable to leave workspace.')
        return
      }
      setShowLeaveModal(false)
      navigate('/workspaces', { replace: true })
    } catch {
      setLeaveError('Unable to leave workspace right now.')
    } finally {
      setLeavingWorkspace(false)
    }
  }

  const getHeaderMeta = () => {
    if (activeView === 'board') {
      return {
        eyebrow: 'Workspace Module',
        title: 'Kanban Task Board',
      }
    }
    if (activeView === 'vault') {
      return {
        eyebrow: 'Workspace Module',
        title: 'Cloud File Vault',
      }
    }
    if (activeView === 'members') {
      return {
        eyebrow: 'Role Governance',
        title: 'Members & Roles',
      }
    }
    if (activeView === 'analytics') {
      return {
        eyebrow: 'Workspace Intelligence',
        title: 'Analytics & AI Insights',
      }
    }
    return {
      eyebrow: 'Real-Time Channel',
      title: activeChannel
        ? `#${cleanChannelName(activeChannel.name)}`
        : 'Channel Chat',
    }
  }

  const headerMeta = getHeaderMeta()

  const getModuleCount = (key) => {
    if (key === 'board') return tasks.length
    if (key === 'vault') return files.length
    if (key === 'analytics') {
      return tasks.length > 0
        ? `${Math.round((tasks.filter((t) => t.status === 'done').length / tasks.length) * 100)}%`
        : 'AI'
    }
    return members.length
  }

  const renderSidebarBody = () => (
    <div className="flex flex-col h-full bg-[var(--td-card)] text-[var(--td-ink)]">
      {/* Workspace Brand + Back to Hub + Invite Chip */}
      <div className="p-4 border-b border-[color:var(--td-line2)] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Link
            to="/workspaces"
            className="td-mono-label inline-flex items-center gap-1.5 text-[10px] text-[var(--td-mute)] hover:text-[var(--td-ink)] transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            All Workspaces
          </Link>

          <button
            type="button"
            onClick={() => setMobileDrawerOpen(false)}
            aria-label="Close navigation drawer"
            className="md:hidden p-1 text-[var(--td-mute)] hover:text-[var(--td-ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <SyncSpaceMark size={20} />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--td-ink)] truncate">
              {workspace.name}
            </p>
            <p className="text-[11px] text-[var(--td-mute)]">
              {members.length} {members.length === 1 ? 'member' : 'members'}
            </p>
          </div>
        </div>

        {isAdminOrOwner && workspace.invite_code && (
          <button
            type="button"
            onClick={handleCopyInviteCode}
            title="Copy workspace invite code"
            className="w-full px-3 py-2 bg-[var(--td-page)] border border-[color:var(--td-line2)] hover:border-[var(--td-ink)] flex items-center justify-between text-xs transition-colors"
          >
            <span className="td-mono-label text-[10px] text-[var(--td-mute)]">
              Invite:{' '}
              <strong className="text-[var(--td-ink)]">
                {workspace.invite_code}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase text-[var(--td-red-ink)]">
              {copiedCode ? (
                <>
                  <Check className="h-3 w-3" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy
                </>
              )}
            </span>
          </button>
        )}
      </div>

      {/* Channels + Workspace Modules */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {sidebarError && (
          <p
            role="alert"
            className="p-2.5 text-[11px] border border-[color:var(--td-red)] bg-[var(--td-peach)]/40 text-[var(--td-red-ink)]"
          >
            {sidebarError}
          </p>
        )}

        {/* Channels Section */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="td-mono-label text-[10px] text-[var(--td-mute)]">
              Channels
            </span>
            {isAdminOrOwner && (
              <button
                type="button"
                onClick={() => {
                  setChannelError('')
                  setShowChannelModal(true)
                }}
                className="inline-flex items-center gap-1 text-[10px] td-mono-label text-[var(--td-red-ink)] hover:text-[var(--td-ink)] transition-colors"
              >
                <Plus className="h-3 w-3" />
                New Channel
              </button>
            )}
          </div>

          <ul className="space-y-1">
            {channels.map((ch) => {
              const label = cleanChannelName(ch.name)
              const isSelected =
                activeView === 'chat' && activeChannel?.id === ch.id
              const canDelete =
                isAdminOrOwner && label.toLowerCase() !== 'general'

              return (
                <li
                  key={ch.id}
                  className={`group flex items-center justify-between border-l-2 transition-colors ${
                    isSelected
                      ? 'border-l-[var(--td-red)] bg-[var(--td-page)] text-[var(--td-ink)] font-semibold'
                      : 'border-l-transparent text-[var(--td-mute)] hover:bg-[var(--td-page)]/60 hover:text-[var(--td-ink)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedChannelId(ch.id)
                      setActiveView('chat')
                      setMobileDrawerOpen(false)
                    }}
                    className="flex-1 flex items-center gap-2 px-3 py-2 text-sm text-left min-w-0"
                  >
                    <Hash
                      className={`h-3.5 w-3.5 shrink-0 ${
                        isSelected
                          ? 'text-[var(--td-red)]'
                          : 'text-[var(--td-soft)]'
                      }`}
                    />
                    <span className="truncate">{label}</span>
                  </button>

                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => handleDeleteChannel(ch.id)}
                      title={`Delete #${label}`}
                      aria-label={`Delete channel #${label}`}
                      className="p-1.5 mr-1 text-[var(--td-soft)] opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-[var(--td-red-ink)] transition-opacity"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </li>
              )
            })}
          </ul>
        </div>

        {/* Workspace Modules Section */}
        <div>
          <p className="td-mono-label text-[10px] text-[var(--td-mute)] mb-2">
            Workspace Modules
          </p>
          <ul className="space-y-1">
            {MODULE_ITEMS.map((item) => {
              const Icon = item.icon
              const isSelected = activeView === item.key
              return (
                <li key={item.key}>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveView(item.key)
                      setMobileDrawerOpen(false)
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-sm border-l-2 transition-colors ${
                      isSelected
                        ? 'border-l-[var(--td-red)] bg-[var(--td-page)] text-[var(--td-ink)] font-semibold'
                        : 'border-l-transparent text-[var(--td-mute)] hover:bg-[var(--td-page)]/60 hover:text-[var(--td-ink)]'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Icon
                        className={`h-3.5 w-3.5 ${
                          isSelected
                            ? 'text-[var(--td-red)]'
                            : 'text-[var(--td-soft)]'
                        }`}
                      />
                      <span>{item.label}</span>
                    </span>
                    <span className="td-mono-label text-[10px] px-1.5 py-0.5 bg-[var(--td-page)] border border-[color:var(--td-line)] text-[var(--td-mute)]">
                      {getModuleCount(item.key)}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </div>

      {/* Bottom User Bar */}
      <div className="p-4 border-t border-[color:var(--td-line2)] bg-[var(--td-page)]/45 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-[3px] bg-[var(--td-box)] text-[var(--td-box-ink)] text-xs font-semibold flex items-center justify-center shrink-0">
              {currentUser.initials}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--td-ink)] truncate">
                {currentUser.name}
              </p>
              <p className="text-[11px] text-[var(--td-mute)] truncate">
                {currentUser.email}
              </p>
            </div>
          </div>
          <RoleBadge role={currentRole} />
        </div>

        {currentRole !== 'owner' && (
          <button
            type="button"
            onClick={() => {
              setLeaveError('')
              setShowLeaveModal(true)
            }}
            className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 border border-[color:var(--td-red)] bg-[var(--td-card)] text-[10px] td-mono-label text-[var(--td-red-ink)] hover:bg-[var(--td-red)] hover:text-white transition-colors"
          >
            <DoorOpen className="h-3 w-3" />
            Leave Workspace
          </button>
        )}

        <button
          type="button"
          onClick={handleSignOut}
          className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 border border-[color:var(--td-line2)] bg-[var(--td-card)] text-[10px] td-mono-label text-[var(--td-mute)] hover:text-[var(--td-ink)] hover:border-[var(--td-ink)] transition-colors"
        >
          <LogOut className="h-3 w-3" />
          Sign Out
        </button>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[var(--td-page)] text-[var(--td-ink)] border-t-4 border-[var(--td-frame)] flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden md:block w-72 shrink-0 border-r border-[color:var(--td-line2)] sticky top-0 h-screen">
        {renderSidebarBody()}
      </aside>

      {/* Mobile Drawer (< 768px) */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-40 md:hidden flex bg-[#17140f]/55"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileDrawerOpen(false)
          }}
        >
          <aside className="w-72 max-w-[85vw] h-full border-r border-[color:var(--td-line2)]">
            {renderSidebarBody()}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-20 bg-[var(--td-card)] border-b border-[color:var(--td-line2)] px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open workspace navigation"
              className="md:hidden p-2 border border-[color:var(--td-line2)] bg-[var(--td-page)] text-[var(--td-ink)]"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="min-w-0">
              <p className="td-mono-label text-[9.5px] text-[var(--td-mute)]">
                {headerMeta.eyebrow}
              </p>
              <h1 className="text-base sm:text-lg font-semibold tracking-tight text-[var(--td-ink)] truncate">
                {headerMeta.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="td-mono-label text-[10px] text-[var(--td-mute)]">
              Workspace Role:
            </span>
            <RoleBadge role={currentRole} />
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 p-4 sm:p-6">
          {dashboard.error && (
            <div
              role="alert"
              className="mb-4 p-3.5 border border-[color:var(--td-red)] bg-[var(--td-peach)]/40 text-xs text-[var(--td-red-ink)] flex items-start gap-2.5"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{dashboard.error}</span>
            </div>
          )}

          {activeView === 'chat' && (
            <ChatPanel
              workspaceId={workspace.id}
              channel={activeChannel}
              members={members}
              currentRole={currentRole}
              currentUser={currentUser}
            />
          )}

          {activeView === 'board' && (
            <TaskBoard
              workspaceId={workspace.id}
              tasks={tasks}
              members={members}
              currentRole={currentRole}
              currentUser={currentUser}
              onTasksChange={handleTasksChange}
            />
          )}

          {activeView === 'vault' && (
            <FileVault
              workspaceId={workspace.id}
              files={files}
              members={members}
              currentRole={currentRole}
              currentUser={currentUser}
              onFilesChange={handleFilesChange}
            />
          )}

          {activeView === 'members' && (
            <MembersPanel
              workspace={workspace}
              members={members}
              currentRole={currentRole}
              currentUser={currentUser}
              onMembersChange={handleMembersChange}
              onWorkspaceDeleted={() =>
                navigate('/workspaces', { replace: true })
              }
              onWorkspaceLeft={() => navigate('/workspaces', { replace: true })}
            />
          )}

          {activeView === 'analytics' && (
            <AnalyticsAIPanel
              workspaceId={workspace.id}
              workspace={workspace}
              tasks={tasks}
              files={files}
              channels={channels}
              members={members}
              currentUser={currentUser}
              onTasksChange={handleTasksChange}
            />
          )}
        </main>
      </div>

      {/* Add Channel Modal */}
      {showChannelModal && (
        <ModalShell
          eyebrow="Team Channels"
          title="Create a new channel"
          onClose={() => !creatingChannel && setShowChannelModal(false)}
        >
          <form onSubmit={handleCreateChannel} noValidate className="space-y-4">
            {channelError && (
              <p
                role="alert"
                className="p-3 text-xs border border-[color:var(--td-red)] bg-[var(--td-peach)]/40 text-[var(--td-red-ink)]"
              >
                {channelError}
              </p>
            )}

            <div>
              <label
                htmlFor="channel-name"
                className="td-mono-label block text-[var(--td-mute)] mb-1.5"
              >
                Channel Name
              </label>
              <div className="relative">
                <Hash className="h-4 w-4 text-[var(--td-soft)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="channel-name"
                  type="text"
                  required
                  disabled={creatingChannel}
                  value={channelNameInput}
                  onChange={(e) => {
                    setChannelNameInput(e.target.value)
                    if (channelError) setChannelError('')
                  }}
                  placeholder="e.g. qa-releases"
                  className="w-full pl-9 pr-3.5 py-2.5 text-sm bg-[var(--td-page)]/50 border border-[color:var(--td-line2)] text-[var(--td-ink)] placeholder:text-[var(--td-soft)] focus:outline-none focus:border-[var(--td-red)] disabled:opacity-60"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="channel-desc"
                className="td-mono-label block text-[var(--td-mute)] mb-1.5"
              >
                Purpose (Optional)
              </label>
              <input
                id="channel-desc"
                type="text"
                disabled={creatingChannel}
                value={channelDescInput}
                onChange={(e) => setChannelDescInput(e.target.value)}
                placeholder="Release QA sign-offs and bug triage"
                className="w-full px-3.5 py-2.5 text-sm bg-[var(--td-page)]/50 border border-[color:var(--td-line2)] text-[var(--td-ink)] placeholder:text-[var(--td-soft)] focus:outline-none focus:border-[var(--td-red)] disabled:opacity-60"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={creatingChannel}
                onClick={() => setShowChannelModal(false)}
                className="px-4 py-2 text-xs td-mono-label border border-[color:var(--td-line2)] text-[var(--td-mute)] hover:text-[var(--td-ink)] disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creatingChannel}
                className="px-5 py-2 text-xs td-mono-label bg-[var(--td-red)] hover:bg-[var(--td-red-ink)] text-white transition-colors disabled:opacity-60"
              >
                {creatingChannel ? 'Creating...' : 'Create Channel'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Leave Workspace Confirmation Modal (Sidebar Trigger) */}
      {showLeaveModal && (
        <LeaveWorkspaceModal
          workspaceName={workspace.name}
          leaving={leavingWorkspace}
          errorMsg={leaveError}
          onClose={() => setShowLeaveModal(false)}
          onConfirm={handleConfirmLeaveWorkspace}
        />
      )}
    </div>
  )
}
