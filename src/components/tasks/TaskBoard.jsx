import { useMemo, useState } from 'react'
import { AlertCircle, ArrowLeft, ArrowRight, Plus, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { formatRole, normaliseRole } from '../../lib/workspaceHelpers'
import { ModalShell, PriorityBadge } from '../ui/WorkspaceUI'

const COLUMNS = [
  { key: 'todo', label: 'To Do', accent: 'border-t-[var(--td-ink)]' },
  {
    key: 'in_progress',
    label: 'In Progress',
    accent: 'border-t-[var(--td-red)]',
  },
  { key: 'done', label: 'Done', accent: 'border-t-[var(--td-green)]' },
]

export default function TaskBoard({
  workspaceId,
  tasks,
  members,
  currentRole,
  currentUser,
  onTasksChange,
}) {
  const [showModal, setShowModal] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState('medium')
  const [assignedTo, setAssignedTo] = useState('')
  const [status, setStatus] = useState('todo')

  const [creating, setCreating] = useState(false)
  const [modalError, setModalError] = useState('')
  const [boardError, setBoardError] = useState('')
  const [busyTaskId, setBusyTaskId] = useState(null)

  const membersByUserId = useMemo(() => {
    const map = {}
    ;(members || []).forEach((m) => {
      map[m.user_id] = m
    })
    return map
  }, [members])

  const canDeleteTask = (task) => {
    const role = normaliseRole(currentRole)
    if (role === 'owner' || role === 'admin') return true
    return task.created_by === currentUser.id
  }

  const handleCreate = async (event) => {
    event.preventDefault()
    setModalError('')
    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setModalError('Please enter a task title.')
      return
    }
    if (!supabase) {
      setModalError('Supabase client is not configured.')
      return
    }

    setCreating(true)
    try {
      const { data, error } = await supabase
        .from('tasks')
        .insert({
          workspace_id: workspaceId,
          title: trimmedTitle,
          description: description.trim() || null,
          priority,
          status,
          assigned_to: assignedTo || null,
          created_by: currentUser.id,
        })
        .select(
          'id, workspace_id, title, description, status, priority, assigned_to, created_by, created_at',
        )
        .single()

      if (error) {
        setModalError(error.message || 'Unable to create task.')
        return
      }

      if (data) {
        onTasksChange((prev) => [data, ...prev])
      }

      setTitle('')
      setDescription('')
      setPriority('medium')
      setStatus('todo')
      setShowModal(false)
    } catch {
      setModalError('Unable to create task right now. Please try again.')
    } finally {
      setCreating(false)
    }
  }

  const handleMoveTask = async (taskId, nextStatus) => {
    if (!supabase) return
    setBoardError('')
    setBusyTaskId(taskId)
    try {
      const { error } = await supabase
        .from('tasks')
        .update({ status: nextStatus })
        .eq('id', taskId)

      if (error) {
        setBoardError(error.message || 'Unable to update task status.')
        return
      }

      onTasksChange((prev) =>
        prev.map((t) => (t.id === taskId ? { ...t, status: nextStatus } : t)),
      )
    } catch {
      setBoardError('Unable to update task status right now.')
    } finally {
      setBusyTaskId(null)
    }
  }

  const handleDeleteTask = async (taskId) => {
    if (!supabase) return
    setBoardError('')
    setBusyTaskId(taskId)
    try {
      const { error } = await supabase.from('tasks').delete().eq('id', taskId)

      if (error) {
        setBoardError(error.message || 'Unable to delete task.')
        return
      }

      onTasksChange((prev) => prev.filter((t) => t.id !== taskId))
    } catch {
      setBoardError('Unable to delete task right now.')
    } finally {
      setBusyTaskId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Board Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-[var(--td-card)] border border-[color:var(--td-line2)] px-5 py-4">
        <div>
          <p className="td-mono-label text-[var(--td-mute)]">
            Shared Kanban Workflow
          </p>
          <p className="mt-1 text-sm text-[var(--td-ink)]">
            Organise tasks across To Do, In Progress, and Done ({tasks.length}{' '}
            total).
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setAssignedTo(members[0]?.user_id || currentUser.id)
            setModalError('')
            setShowModal(true)
          }}
          className="inline-flex items-stretch h-10 td-mono-label text-white group"
        >
          <span className="flex items-center gap-2 px-4 bg-[var(--td-red)] group-hover:bg-[var(--td-red-ink)] transition-colors">
            <Plus className="h-3.5 w-3.5" />
            New Task
          </span>
          <span className="flex items-center justify-center w-10 bg-[var(--td-box)] text-[var(--td-box-ink)]">
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </button>
      </div>

      {/* Board Error Banner */}
      {boardError && (
        <div
          role="alert"
          className="p-3.5 border border-[color:var(--td-red)] bg-[var(--td-peach)]/40 text-xs text-[var(--td-red-ink)] flex items-start gap-2.5"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{boardError}</span>
        </div>
      )}

      {/* 3-Column Kanban Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {COLUMNS.map((col, colIndex) => {
          const columnTasks = tasks.filter((t) => t.status === col.key)
          const prevStatus = colIndex > 0 ? COLUMNS[colIndex - 1].key : null
          const nextStatus =
            colIndex < COLUMNS.length - 1 ? COLUMNS[colIndex + 1].key : null

          return (
            <div
              key={col.key}
              className={`bg-[var(--td-card)] border border-[color:var(--td-line2)] border-t-4 ${col.accent} flex flex-col min-h-[340px]`}
            >
              <div className="px-4 py-3 border-b border-[color:var(--td-line)] flex items-center justify-between">
                <span className="td-mono-label font-semibold text-[var(--td-ink)]">
                  {col.label}
                </span>
                <span className="td-mono-label px-2 py-0.5 text-[10px] bg-[var(--td-page)] border border-[color:var(--td-line2)] text-[var(--td-mute)]">
                  {columnTasks.length}
                </span>
              </div>

              <div className="p-3.5 space-y-3 flex-1 bg-[var(--td-page)]/35">
                {columnTasks.length === 0 ? (
                  <div className="py-10 px-4 text-center border border-dashed border-[color:var(--td-line2)] text-xs text-[var(--td-soft)]">
                    No tasks in {col.label}
                  </div>
                ) : (
                  columnTasks.map((task) => {
                    const allowDelete = canDeleteTask(task)
                    const isBusy = busyTaskId === task.id
                    const assigneeName = task.assigned_to
                      ? membersByUserId[task.assigned_to]?.name ||
                        (task.assigned_to === currentUser.id
                          ? currentUser.name
                          : 'Team Member')
                      : 'Unassigned'

                    return (
                      <div
                        key={task.id}
                        className="bg-[var(--td-card)] border border-[color:var(--td-line2)] p-4 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2.5">
                            <PriorityBadge priority={task.priority} />
                            {allowDelete && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDeleteTask(task.id)}
                                title="Delete task"
                                aria-label={`Delete task ${task.title}`}
                                className="p-1 text-[var(--td-soft)] hover:text-[var(--td-red-ink)] disabled:opacity-40 transition-colors"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>

                          <h3 className="text-sm font-semibold text-[var(--td-ink)] leading-snug">
                            {task.title}
                          </h3>
                          {task.description && (
                            <p className="mt-1.5 text-xs text-[var(--td-mute)] leading-relaxed">
                              {task.description}
                            </p>
                          )}
                        </div>

                        <div className="pt-3 border-t border-[color:var(--td-line)] flex items-center justify-between gap-2">
                          <span className="text-[11px] text-[var(--td-mute)] truncate">
                            Assignee:{' '}
                            <strong className="font-medium text-[var(--td-ink)]">
                              {assigneeName}
                            </strong>
                          </span>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={!prevStatus || isBusy}
                              onClick={() =>
                                prevStatus && handleMoveTask(task.id, prevStatus)
                              }
                              title={
                                prevStatus
                                  ? `Move to ${COLUMNS[colIndex - 1].label}`
                                  : undefined
                              }
                              aria-label="Move task left"
                              className="p-1.5 border border-[color:var(--td-line2)] bg-[var(--td-page)] text-[var(--td-ink)] hover:border-[var(--td-red)] hover:text-[var(--td-red-ink)] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                            >
                              <ArrowLeft className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={!nextStatus || isBusy}
                              onClick={() =>
                                nextStatus && handleMoveTask(task.id, nextStatus)
                              }
                              title={
                                nextStatus
                                  ? `Move to ${COLUMNS[colIndex + 1].label}`
                                  : undefined
                              }
                              aria-label="Move task right"
                              className="p-1.5 border border-[color:var(--td-line2)] bg-[var(--td-page)] text-[var(--td-ink)] hover:border-[var(--td-red)] hover:text-[var(--td-red-ink)] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                            >
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* + New Task Modal */}
      {showModal && (
        <ModalShell
          eyebrow="Kanban Board"
          title="Create a collaborative task"
          onClose={() => !creating && setShowModal(false)}
        >
          <form onSubmit={handleCreate} noValidate className="space-y-4">
            {modalError && (
              <p
                role="alert"
                className="p-3 text-xs border border-[color:var(--td-red)] bg-[var(--td-peach)]/40 text-[var(--td-red-ink)]"
              >
                {modalError}
              </p>
            )}

            <div>
              <label
                htmlFor="task-title"
                className="td-mono-label block text-[var(--td-mute)] mb-1.5"
              >
                Task Title
              </label>
              <input
                id="task-title"
                type="text"
                required
                disabled={creating}
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value)
                  if (modalError) setModalError('')
                }}
                placeholder="e.g. Configure channel storage bucket rules"
                className="w-full px-3.5 py-2.5 text-sm bg-[var(--td-page)]/50 border border-[color:var(--td-line2)] text-[var(--td-ink)] placeholder:text-[var(--td-soft)] focus:outline-none focus:border-[var(--td-red)] disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="task-desc"
                className="td-mono-label block text-[var(--td-mute)] mb-1.5"
              >
                Description
              </label>
              <textarea
                id="task-desc"
                rows={3}
                disabled={creating}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Outline acceptance criteria or details..."
                className="w-full px-3.5 py-2.5 text-sm bg-[var(--td-page)]/50 border border-[color:var(--td-line2)] text-[var(--td-ink)] placeholder:text-[var(--td-soft)] focus:outline-none focus:border-[var(--td-red)] resize-none disabled:opacity-60"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="task-priority"
                  className="td-mono-label block text-[var(--td-mute)] mb-1.5"
                >
                  Priority
                </label>
                <select
                  id="task-priority"
                  disabled={creating}
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[var(--td-page)]/50 border border-[color:var(--td-line2)] text-[var(--td-ink)] focus:outline-none focus:border-[var(--td-red)] disabled:opacity-60"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="task-status"
                  className="td-mono-label block text-[var(--td-mute)] mb-1.5"
                >
                  Initial Status
                </label>
                <select
                  id="task-status"
                  disabled={creating}
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-[var(--td-page)]/50 border border-[color:var(--td-line2)] text-[var(--td-ink)] focus:outline-none focus:border-[var(--td-red)] disabled:opacity-60"
                >
                  <option value="todo">To Do</option>
                  <option value="in_progress">In Progress</option>
                  <option value="done">Done</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="task-assignee"
                className="td-mono-label block text-[var(--td-mute)] mb-1.5"
              >
                Assignee
              </label>
              <select
                id="task-assignee"
                disabled={creating}
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full px-3 py-2.5 text-sm bg-[var(--td-page)]/50 border border-[color:var(--td-line2)] text-[var(--td-ink)] focus:outline-none focus:border-[var(--td-red)] disabled:opacity-60"
              >
                <option value="">Unassigned</option>
                {members.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.name} ({formatRole(m.role)})
                  </option>
                ))}
              </select>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={creating}
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-xs td-mono-label border border-[color:var(--td-line2)] text-[var(--td-mute)] hover:text-[var(--td-ink)] disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-5 py-2 text-xs td-mono-label bg-[var(--td-red)] hover:bg-[var(--td-red-ink)] text-white transition-colors disabled:opacity-60"
              >
                {creating ? 'Creating...' : 'Create Task'}
              </button>
            </div>
          </form>
        </ModalShell>
      )}
    </div>
  )
}
