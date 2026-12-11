import { useState } from 'react'
import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  DoorOpen,
  ShieldCheck,
  UserMinus,
} from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import {
  formatShortDate,
  leaveWorkspaceMembership,
  normaliseRole,
} from '../../lib/workspaceHelpers'
import {
  LeaveWorkspaceModal,
  ModalShell,
  RoleBadge,
} from '../ui/WorkspaceUI'

export default function MembersPanel({
  workspace,
  members,
  currentRole,
  currentUser,
  onMembersChange,
  onWorkspaceDeleted,
  onWorkspaceLeft,
}) {
  const [copied, setCopied] = useState(false)
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [deletingWorkspace, setDeletingWorkspace] = useState(false)
  const [confirmLeaveOpen, setConfirmLeaveOpen] = useState(false)
  const [leavingWorkspace, setLeavingWorkspace] = useState(false)
  const [leaveError, setLeaveError] = useState('')
  const [busyMemberId, setBusyMemberId] = useState(null)
  const [panelError, setPanelError] = useState('')

  const role = normaliseRole(currentRole)
  const isOwner = role === 'owner'
  const isAdminOrOwner = role === 'owner' || role === 'admin'

  const handleCopyInvite = async () => {
    try {
      await navigator.clipboard.writeText(workspace.invite_code)
    } catch {
      // Fallback safely if clipboard API is unavailable
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }

  const canRemoveMember = (member) => {
    const targetRole = normaliseRole(member.role)
    if (targetRole === 'owner') return false
    if (isOwner) return true
    if (role === 'admin') return targetRole === 'member'
    return false
  }

  const handleRoleUpdate = async (memberRowId, nextRole) => {
    if (!supabase) return
    setPanelError('')
    setBusyMemberId(memberRowId)
    try {
      const { error } = await supabase
        .from('workspace_members')
        .update({ role: nextRole })
        .eq('id', memberRowId)

      if (error) {
        setPanelError(error.message || 'Unable to update member role.')
        return
      }

      onMembersChange((prev) =>
        prev.map((m) => (m.id === memberRowId ? { ...m, role: nextRole } : m)),
      )
    } catch {
      setPanelError('Unable to update member role right now.')
    } finally {
      setBusyMemberId(null)
    }
  }

  const handleRemoveMember = async (memberRowId) => {
    if (!supabase) return
    setPanelError('')
    setBusyMemberId(memberRowId)
    try {
      const { error } = await supabase
        .from('workspace_members')
        .delete()
        .eq('id', memberRowId)

      if (error) {
        setPanelError(error.message || 'Unable to remove workspace member.')
        return
      }

      onMembersChange((prev) => prev.filter((m) => m.id !== memberRowId))
    } catch {
      setPanelError('Unable to remove workspace member right now.')
    } finally {
      setBusyMemberId(null)
    }
  }

  const handleDeleteWorkspace = async () => {
    if (!supabase) return
    setPanelError('')
    setDeletingWorkspace(true)
    try {
      const { error } = await supabase
        .from('workspaces')
        .delete()
        .eq('id', workspace.id)

      if (error) {
        setPanelError(error.message || 'Unable to delete workspace.')
        setConfirmDeleteOpen(false)
        return
      }

      setConfirmDeleteOpen(false)
      onWorkspaceDeleted()
    } catch {
      setPanelError('Unable to delete workspace right now.')
      setConfirmDeleteOpen(false)
    } finally {
      setDeletingWorkspace(false)
    }
  }

  const handleLeaveWorkspace = async () => {
    if (!supabase || !currentUser?.id) return
    setLeaveError('')
    setLeavingWorkspace(true)
    try {
      const { error } = await leaveWorkspaceMembership(
        supabase,
        workspace.id,
        currentUser.id,
      )
      if (error) {
        setLeaveError(error.message || 'Unable to leave workspace.')
        return
      }
      setConfirmLeaveOpen(false)
      onWorkspaceLeft()
    } catch {
      setLeaveError('Unable to leave workspace right now.')
    } finally {
      setLeavingWorkspace(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Invite Code Card (Owner & Admin) */}
      <div className="bg-[var(--td-card)] border border-[color:var(--td-line2)] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="td-mono-label text-[var(--td-mute)]">
            Role-Based Access Governance
          </p>
          <p className="mt-1 text-sm text-[var(--td-ink)]">
            {members.length} {members.length === 1 ? 'member' : 'members'} in{' '}
            <strong>{workspace.name}</strong>.
          </p>
        </div>

        {isAdminOrOwner ? (
          <div className="flex items-center gap-3 bg-[var(--td-page)] border border-[color:var(--td-line2)] px-4 py-2.5">
            <div>
              <p className="td-mono-label text-[9px] text-[var(--td-mute)]">
                Workspace Invite Code
              </p>
              <p className="font-mono text-sm font-semibold text-[var(--td-ink)]">
                {workspace.invite_code}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyInvite}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[var(--td-box)] text-[var(--td-box-ink)] hover:bg-[var(--td-red)] transition-colors td-mono-label text-[10px]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 px-3.5 py-2 bg-[var(--td-page)] border border-[color:var(--td-line2)] text-xs text-[var(--td-mute)]">
            <ShieldCheck className="h-4 w-4 text-[var(--td-green)] shrink-0" />
            <span>
              Invite codes &amp; member moderation require Admin or Owner
              authorisation.
            </span>
          </div>
        )}
      </div>

      {/* Inline Error Alert */}
      {panelError && (
        <div
          role="alert"
          className="p-3.5 border border-[color:var(--td-red)] bg-[var(--td-peach)]/40 text-xs text-[var(--td-red-ink)] flex items-start gap-2.5"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{panelError}</span>
        </div>
      )}

      {/* Members Table */}
      <div className="bg-[var(--td-card)] border border-[color:var(--td-line2)] overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[color:var(--td-line2)] bg-[var(--td-page)]/60">
              <th className="py-3 px-4 td-mono-label text-[10px] text-[var(--td-mute)] font-medium">
                Member
              </th>
              <th className="py-3 px-4 td-mono-label text-[10px] text-[var(--td-mute)] font-medium">
                Role
              </th>
              <th className="py-3 px-4 td-mono-label text-[10px] text-[var(--td-mute)] font-medium hidden sm:table-cell">
                Joined
              </th>
              {isAdminOrOwner && (
                <th className="py-3 px-4 td-mono-label text-[10px] text-[var(--td-mute)] font-medium text-right">
                  Governance Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-[color:var(--td-line)] text-sm">
            {members.map((member) => {
              const targetRole = normaliseRole(member.role)
              const showRemove = canRemoveMember(member)
              const showPromote = isOwner && targetRole === 'member'
              const showDemote = isOwner && targetRole === 'admin'
              const isBusy = busyMemberId === member.id

              return (
                <tr
                  key={member.id}
                  className="hover:bg-[var(--td-page)]/35 transition-colors"
                >
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-[3px] bg-[var(--td-box)] text-[var(--td-box-ink)] text-xs font-semibold flex items-center justify-center shrink-0">
                        {member.initials}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--td-ink)] truncate">
                          {member.name}
                        </p>
                        <p className="text-xs text-[var(--td-mute)] truncate">
                          {member.email}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <RoleBadge role={member.role} />
                  </td>

                  <td className="py-3.5 px-4 font-mono text-xs text-[var(--td-mute)] hidden sm:table-cell whitespace-nowrap">
                    {formatShortDate(member.joined_at)}
                  </td>

                  {isAdminOrOwner && (
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {showPromote && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRoleUpdate(member.id, 'admin')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[color:var(--td-line2)] bg-[var(--td-page)] text-[10px] td-mono-label text-[var(--td-ink)] hover:border-[var(--td-ink)] disabled:opacity-40 transition-colors"
                          >
                            <ArrowUp className="h-3 w-3 text-[var(--td-green)]" />
                            Promote → Admin
                          </button>
                        )}

                        {showDemote && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRoleUpdate(member.id, 'member')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[color:var(--td-line2)] bg-[var(--td-page)] text-[10px] td-mono-label text-[var(--td-mute)] hover:text-[var(--td-ink)] hover:border-[var(--td-ink)] disabled:opacity-40 transition-colors"
                          >
                            <ArrowDown className="h-3 w-3" />
                            Demote → Member
                          </button>
                        )}

                        {showRemove && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRemoveMember(member.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[color:var(--td-line2)] bg-[var(--td-page)] text-[10px] td-mono-label text-[var(--td-red-ink)] hover:border-[var(--td-red)] hover:bg-[var(--td-red)] hover:text-white disabled:opacity-40 transition-colors"
                          >
                            <UserMinus className="h-3 w-3" />
                            Remove
                          </button>
                        )}

                        {!showPromote && !showDemote && !showRemove && (
                          <span className="td-mono-label text-[10px] text-[var(--td-soft)]">
                            Protected
                          </span>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Non-Owner Leave Workspace Card */}
      {!isOwner && (
        <div className="bg-[var(--td-card)] border border-[color:var(--td-line2)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <DoorOpen className="h-5 w-5 text-[var(--td-mute)] shrink-0 mt-0.5" />
            <div>
              <p className="td-mono-label text-[var(--td-mute)]">
                Workspace Membership
              </p>
              <p className="mt-1 text-sm font-medium text-[var(--td-ink)]">
                Leave this workspace
              </p>
              <p className="mt-0.5 text-xs text-[var(--td-mute)]">
                You will lose access to channels, tasks, and files unless you
                rejoin with an invite code.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setLeaveError('')
              setConfirmLeaveOpen(true)
            }}
            className="px-4 py-2.5 border border-[color:var(--td-red)] text-[var(--td-red-ink)] hover:bg-[var(--td-red)] hover:text-white td-mono-label text-xs shrink-0 transition-colors"
          >
            Leave Workspace
          </button>
        </div>
      )}

      {/* Owner-only Danger Zone */}
      {isOwner && (
        <div className="bg-[var(--td-card)] border border-[color:var(--td-red)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-[var(--td-red)] shrink-0 mt-0.5" />
            <div>
              <p className="td-mono-label text-[var(--td-red-ink)]">
                Danger Zone
              </p>
              <p className="mt-1 text-sm font-medium text-[var(--td-ink)]">
                Delete this workspace permanently
              </p>
              <p className="mt-0.5 text-xs text-[var(--td-mute)]">
                Only the Workspace Owner can permanently delete channels,
                messages, Kanban tasks, and stored files.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="px-4 py-2.5 bg-[var(--td-red)] hover:bg-[var(--td-red-ink)] text-white td-mono-label text-xs shrink-0 transition-colors"
          >
            Delete Workspace
          </button>
        </div>
      )}

      {/* Confirm Workspace Deletion Modal */}
      {confirmDeleteOpen && (
        <ModalShell
          eyebrow="Danger Zone"
          title={`Delete "${workspace.name}"?`}
          onClose={() => !deletingWorkspace && setConfirmDeleteOpen(false)}
        >
          <p className="text-sm text-[var(--td-mute)] leading-relaxed">
            This permanently deletes the workspace and all channels, messages,
            tasks, and file metadata from PostgreSQL.
          </p>

          <div className="mt-6 flex items-center justify-end gap-3">
            <button
              type="button"
              disabled={deletingWorkspace}
              onClick={() => setConfirmDeleteOpen(false)}
              className="px-4 py-2 text-xs td-mono-label border border-[color:var(--td-line2)] text-[var(--td-mute)] hover:text-[var(--td-ink)] disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={deletingWorkspace}
              onClick={handleDeleteWorkspace}
              className="px-5 py-2 text-xs td-mono-label bg-[var(--td-red)] hover:bg-[var(--td-red-ink)] text-white transition-colors disabled:opacity-60"
            >
              {deletingWorkspace ? 'Deleting...' : 'Confirm Delete'}
            </button>
          </div>
        </ModalShell>
      )}
      {/* Confirm Leave Workspace Modal */}
      {confirmLeaveOpen && (
        <LeaveWorkspaceModal
          workspaceName={workspace.name}
          leaving={leavingWorkspace}
          errorMsg={leaveError}
          onClose={() => setConfirmLeaveOpen(false)}
          onConfirm={handleLeaveWorkspace}
        />
      )}
    </div>
  )
}
