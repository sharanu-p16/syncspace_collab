import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  FileText,
  HardDrive,
  ListChecks,
  MessageSquare,
  Plus,
  RefreshCw,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import { cleanChannelName } from '../../lib/workspaceHelpers'
import { PriorityBadge, RoleBadge } from '../ui/WorkspaceUI'

const STORAGE_QUOTA_MB = 10

function generateGoalSuggestions(rawGoal) {
  const goal = String(rawGoal || '').trim()
  const lower = goal.toLowerCase()

  if (/(demo|present|pitch|launch|release|showcase)/.test(lower)) {
    return [
      {
        title: `Finalise walkthrough script for "${goal}"`,
        description:
          'Verify end-to-end user flow across channels, Kanban board, and Cloud File Vault before presentation.',
        priority: 'high',
      },
      {
        title: 'Seed realistic sample data & verify clean UI states',
        description:
          'Confirm empty states, role badges, and signed file previews render smoothly across desktop and mobile.',
        priority: 'medium',
      },
      {
        title: 'Run production build & smoke-check Vercel deployment',
        description:
          'Ensure SPA rewrites, environment keys, and real-time subscriptions connect cleanly in production.',
        priority: 'high',
      },
    ]
  }

  if (/(mobile|ui|responsive|layout|design|css|ux)/.test(lower)) {
    return [
      {
        title: `Audit 375px & 768px breakpoints for "${goal}"`,
        description:
          'Check mobile navigation drawer, Kanban column stacking, and form input ergonomics on small viewports.',
        priority: 'high',
      },
      {
        title: 'Standardise hairline spacing and button states',
        description:
          'Verify consistent contrast, focus rings, and loading feedback across modals and interactive controls.',
        priority: 'medium',
      },
      {
        title: 'Verify reduced-motion and accessibility labels',
        description:
          'Confirm ARIA labels, keyboard Escape handling, and password visibility toggles across auth screens.',
        priority: 'low',
      },
    ]
  }

  if (/(security|rls|auth|policy|permission|database|supabase)/.test(lower)) {
    return [
      {
        title: `Verify PostgreSQL RLS policies for "${goal}"`,
        description:
          'Confirm unauthenticated visitors are blocked from all tables and private storage objects.',
        priority: 'high',
      },
      {
        title: 'Test Owner, Admin, and Member role boundaries',
        description:
          'Validate channel deletion rules, member removal guards, and own-content deletion constraints.',
        priority: 'high',
      },
      {
        title: 'Audit signed URL expiry and 10 MB upload guard',
        description:
          'Confirm private workspace-files bucket issues 60s signed URLs and cleans up orphaned objects on error.',
        priority: 'medium',
      },
    ]
  }

  return [
    {
      title: `Define scope & milestones for "${goal}"`,
      description: `Break "${goal}" into concrete deliverables and assign clear owners on the Kanban board.`,
      priority: 'high',
    },
    {
      title: `Share reference brief for "${goal}" in #general`,
      description:
        'Post context in the team channel and upload supporting specs to the Cloud File Vault.',
      priority: 'medium',
    },
    {
      title: `Review completion checklist for "${goal}"`,
      description:
        'Verify task progress across team members and mark completed deliverables as Done.',
      priority: 'low',
    },
  ]
}

export default function AnalyticsAIPanel({
  workspaceId,
  workspace,
  tasks,
  files,
  channels,
  members,
  currentUser,
  onTasksChange,
}) {
  const [messagesState, setMessagesState] = useState({
    workspaceId: null,
    items: [],
    loading: Boolean(supabase && workspaceId),
    error: '',
  })

  const [sprintBrief, setSprintBrief] = useState(null)
  const [bottlenecks, setBottlenecks] = useState(null)
  const [goalInput, setGoalInput] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [addedKeys, setAddedKeys] = useState({})
  const [addingKey, setAddingKey] = useState('')
  const [aiError, setAiError] = useState('')

  const fetchMessages = async () => {
    if (!supabase || !workspaceId) return
    setMessagesState((prev) => ({ ...prev, loading: true, error: '' }))
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('id, channel_id, sender_id, content, created_at')
        .eq('workspace_id', workspaceId)
        .order('created_at', { ascending: false })

      if (error) {
        setMessagesState({
          workspaceId,
          items: [],
          loading: false,
          error: error.message || 'Unable to load workspace message metrics.',
        })
        return
      }

      setMessagesState({
        workspaceId,
        items: data || [],
        loading: false,
        error: '',
      })
    } catch {
      setMessagesState({
        workspaceId,
        items: [],
        loading: false,
        error: 'Unable to load workspace message metrics.',
      })
    }
  }

  useEffect(() => {
    if (!supabase || !workspaceId) return undefined
    let active = true

    const load = async () => {
      try {
        const { data, error } = await supabase
          .from('messages')
          .select('id, channel_id, sender_id, content, created_at')
          .eq('workspace_id', workspaceId)
          .order('created_at', { ascending: false })

        if (!active) return
        if (error) {
          setMessagesState({
            workspaceId,
            items: [],
            loading: false,
            error: error.message || 'Unable to load workspace message metrics.',
          })
          return
        }
        setMessagesState({
          workspaceId,
          items: data || [],
          loading: false,
          error: '',
        })
      } catch {
        if (active) {
          setMessagesState({
            workspaceId,
            items: [],
            loading: false,
            error: 'Unable to load workspace message metrics.',
          })
        }
      }
    }

    load()
    return () => {
      active = false
    }
  }, [workspaceId])

  const messages = useMemo(
    () => (messagesState.workspaceId === workspaceId ? messagesState.items : []),
    [messagesState.workspaceId, messagesState.items, workspaceId],
  )
  const loadingMessages =
    Boolean(supabase && workspaceId) &&
    (messagesState.workspaceId !== workspaceId || messagesState.loading)

  const metrics = useMemo(() => {
    const totalTasks = tasks.length
    const todoCount = tasks.filter((t) => t.status === 'todo').length
    const inProgressCount = tasks.filter(
      (t) => t.status === 'in_progress',
    ).length
    const doneCount = tasks.filter((t) => t.status === 'done').length
    const activeTasks = todoCount + inProgressCount
    const completionRate =
      totalTasks > 0 ? Math.round((doneCount / totalTasks) * 100) : 0

    const highCount = tasks.filter((t) => t.priority === 'high').length
    const mediumCount = tasks.filter((t) => t.priority === 'medium').length
    const lowCount = tasks.filter((t) => t.priority === 'low').length
    const openHighCount = tasks.filter(
      (t) => t.priority === 'high' && t.status !== 'done',
    ).length

    const totalStorageBytes = files.reduce(
      (sum, f) => sum + Number(f.file_size || 0),
      0,
    )
    const storageMb = totalStorageBytes / (1024 * 1024)
    const storagePct = Math.min(
      100,
      Math.round((storageMb / STORAGE_QUOTA_MB) * 100),
    )

    const channelMessageCounts = {}
    const senderMessageCounts = {}
    messages.forEach((m) => {
      channelMessageCounts[m.channel_id] =
        (channelMessageCounts[m.channel_id] || 0) + 1
      senderMessageCounts[m.sender_id] =
        (senderMessageCounts[m.sender_id] || 0) + 1
    })

    let topChannel = channels[0] || null
    let topChannelCount = 0
    channels.forEach((ch) => {
      const count = channelMessageCounts[ch.id] || 0
      if (count > topChannelCount) {
        topChannelCount = count
        topChannel = ch
      }
    })

    const assignedCounts = {}
    const openAssignedCounts = {}
    tasks.forEach((t) => {
      if (!t.assigned_to) return
      assignedCounts[t.assigned_to] = (assignedCounts[t.assigned_to] || 0) + 1
      if (t.status !== 'done') {
        openAssignedCounts[t.assigned_to] =
          (openAssignedCounts[t.assigned_to] || 0) + 1
      }
    })

    const memberActivity = members.map((m) => ({
      ...m,
      tasksAssigned: assignedCounts[m.user_id] || 0,
      openTasksAssigned: openAssignedCounts[m.user_id] || 0,
      messagesSent: senderMessageCounts[m.user_id] || 0,
    }))

    return {
      totalTasks,
      todoCount,
      inProgressCount,
      doneCount,
      activeTasks,
      completionRate,
      highCount,
      mediumCount,
      lowCount,
      openHighCount,
      storageMb,
      storagePct,
      topChannel,
      topChannelCount,
      memberActivity,
    }
  }, [tasks, files, messages, channels, members])

  const maxMemberTasks = Math.max(
    1,
    ...metrics.memberActivity.map((m) => m.tasksAssigned),
  )
  const maxMemberMessages = Math.max(
    1,
    ...metrics.memberActivity.map((m) => m.messagesSent),
  )

  const handleGenerateSprintBrief = () => {
    const topChannelLabel = metrics.topChannel
      ? `#${cleanChannelName(metrics.topChannel.name)}`
      : '#general'

    const healthLabel =
      metrics.totalTasks === 0
        ? 'No tasks logged yet — initialise your sprint backlog on the Kanban Board.'
        : metrics.completionRate >= 70
          ? 'Healthy delivery velocity across active sprint deliverables.'
          : metrics.openHighCount > 0
            ? 'Attention required — open high-priority tasks need immediate focus.'
            : 'Steady in-progress execution across team channels.'

    setSprintBrief({
      workspaceName: workspace.name,
      healthLabel,
      completionRate: metrics.completionRate,
      doneCount: metrics.doneCount,
      totalTasks: metrics.totalTasks,
      topChannelLabel,
      topChannelCount: metrics.topChannelCount,
      totalMessages: messages.length,
      storageMb: metrics.storageMb.toFixed(2),
      fileCount: files.length,
      openHighCount: metrics.openHighCount,
      memberCount: members.length,
    })
  }

  const handleDetectBottlenecks = () => {
    const findings = []

    const unassignedHigh = tasks.filter(
      (t) => t.priority === 'high' && t.status !== 'done' && !t.assigned_to,
    )
    if (unassignedHigh.length > 0) {
      findings.push({
        severity: 'high',
        title: `${unassignedHigh.length} unassigned high-priority ${unassignedHigh.length === 1 ? 'task' : 'tasks'}`,
        detail: `Unowned tasks (${unassignedHigh
          .slice(0, 2)
          .map((t) => `"${t.title}"`)
          .join(', ')}) risk stalling delivery. Assign an owner in Kanban Board.`,
      })
    }

    const stalledTodo = tasks.filter((t) => t.status === 'todo')
    if (stalledTodo.length > metrics.inProgressCount + metrics.doneCount && stalledTodo.length >= 2) {
      findings.push({
        severity: 'medium',
        title: `Backlog build-up in To Do (${stalledTodo.length} queued)`,
        detail:
          'More tasks are waiting in To Do than actively moving through In Progress or Done. Pull top-priority items into In Progress.',
      })
    }

    if (metrics.memberActivity.length > 1) {
      const openLoads = metrics.memberActivity.map((m) => m.openTasksAssigned)
      const maxLoad = Math.max(...openLoads)
      const minLoad = Math.min(...openLoads)
      if (maxLoad - minLoad >= 2) {
        const overloaded = metrics.memberActivity.find(
          (m) => m.openTasksAssigned === maxLoad,
        )
        const available = metrics.memberActivity.find(
          (m) => m.openTasksAssigned === minLoad,
        )
        findings.push({
          severity: 'medium',
          title: 'Workload imbalance detected across team members',
          detail: `${overloaded?.name} holds ${maxLoad} open tasks while ${available?.name} holds ${minLoad}. Rebalance assignments to keep sprint velocity even.`,
        })
      }
    }

    if (metrics.openHighCount > 0 && unassignedHigh.length === 0) {
      findings.push({
        severity: 'medium',
        title: `${metrics.openHighCount} active high-priority ${metrics.openHighCount === 1 ? 'item' : 'items'} in progress`,
        detail:
          'High-priority work is assigned cleanly; monitor progress in team channels until moved to Done.',
      })
    }

    if (findings.length === 0) {
      findings.push({
        severity: 'ok',
        title: 'No workflow bottlenecks detected',
        detail:
          'Task ownership, Kanban progression, and high-priority coverage look balanced across your workspace.',
      })
    }

    setBottlenecks(findings)
  }

  const handleSuggestTasks = (event) => {
    event.preventDefault()
    setAiError('')
    const trimmed = goalInput.trim()
    if (!trimmed) {
      setAiError('Enter a short goal (e.g. "Prepare final demo") to generate task suggestions.')
      return
    }
    const generated = generateGoalSuggestions(trimmed).map((item, idx) => ({
      ...item,
      key: `${Date.now()}-${idx}`,
    }))
    setSuggestions(generated)
    setAddedKeys({})
  }

  const handleAddSuggestedTask = async (suggestion) => {
    if (!supabase) {
      setAiError('Supabase client is not configured.')
      return
    }
    setAiError('')
    setAddingKey(suggestion.key)

    try {
      const { data, error } = await supabase
        .from('tasks')
        .insert({
          workspace_id: workspaceId,
          title: suggestion.title,
          description: suggestion.description,
          priority: suggestion.priority,
          status: 'todo',
          assigned_to: null,
          created_by: currentUser.id,
        })
        .select(
          'id, workspace_id, title, description, status, priority, assigned_to, created_by, created_at',
        )
        .single()

      if (error) {
        setAiError(error.message || 'Unable to add suggested task to Kanban.')
        return
      }

      if (data) {
        onTasksChange((prev) => [data, ...prev])
      }

      setAddedKeys((prev) => ({ ...prev, [suggestion.key]: true }))
    } catch {
      setAiError('Unable to add suggested task right now.')
    } finally {
      setAddingKey('')
    }
  }

  const workflowBars = [
    {
      label: 'To Do',
      count: metrics.todoCount,
      color: 'bg-[var(--td-ink)]',
    },
    {
      label: 'In Progress',
      count: metrics.inProgressCount,
      color: 'bg-[var(--td-red)]',
    },
    {
      label: 'Done',
      count: metrics.doneCount,
      color: 'bg-[var(--td-green)]',
    },
  ]

  const priorityBars = [
    {
      label: 'High',
      count: metrics.highCount,
      color: 'bg-[var(--td-red)]',
    },
    {
      label: 'Medium',
      count: metrics.mediumCount,
      color: 'bg-[#d97706]',
    },
    {
      label: 'Low',
      count: metrics.lowCount,
      color: 'bg-[var(--td-soft)]',
    },
  ]

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="bg-[var(--td-card)] border border-[color:var(--td-line2)] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="td-mono-label text-[var(--td-mute)]">
            Live Workspace Telemetry
          </p>
          <p className="mt-1 text-sm text-[var(--td-ink)]">
            Real-time analytics aggregated from PostgreSQL{' '}
            <span className="font-mono text-xs">tasks</span>,{' '}
            <span className="font-mono text-xs">messages</span>,{' '}
            <span className="font-mono text-xs">files</span>, and{' '}
            <span className="font-mono text-xs">workspace_members</span>.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchMessages}
          disabled={loadingMessages}
          className="inline-flex items-center gap-2 px-3.5 py-2 border border-[color:var(--td-line2)] bg-[var(--td-page)] hover:border-[var(--td-ink)] text-xs td-mono-label text-[var(--td-ink)] disabled:opacity-50 transition-colors"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${loadingMessages ? 'animate-spin' : ''}`}
          />
          Refresh Metrics
        </button>
      </div>

      {messagesState.error && (
        <div
          role="alert"
          className="p-3.5 border border-[color:var(--td-red)] bg-[var(--td-peach)]/40 text-xs text-[var(--td-red-ink)] flex items-start gap-2.5"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{messagesState.error}</span>
        </div>
      )}

      {/* 4 Editorial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[var(--td-card)] border border-[color:var(--td-line2)] border-t-4 border-t-[var(--td-green)] p-5">
          <div className="flex items-center justify-between text-[var(--td-mute)]">
            <span className="td-mono-label text-[10px]">
              Task Completion Rate
            </span>
            <TrendingUp className="h-4 w-4 text-[var(--td-green)]" />
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-[var(--td-ink)] tabular-nums">
            {metrics.completionRate}%
          </p>
          <p className="mt-1 text-xs text-[var(--td-mute)]">
            {metrics.doneCount} of {metrics.totalTasks}{' '}
            {metrics.totalTasks === 1 ? 'task' : 'tasks'} completed
          </p>
        </div>

        <div className="bg-[var(--td-card)] border border-[color:var(--td-line2)] border-t-4 border-t-[var(--td-red)] p-5">
          <div className="flex items-center justify-between text-[var(--td-mute)]">
            <span className="td-mono-label text-[10px]">Active Tasks</span>
            <ListChecks className="h-4 w-4 text-[var(--td-red)]" />
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-[var(--td-ink)] tabular-nums">
            {metrics.activeTasks}
          </p>
          <p className="mt-1 text-xs text-[var(--td-mute)]">
            {metrics.todoCount} To Do · {metrics.inProgressCount} In Progress
          </p>
        </div>

        <div className="bg-[var(--td-card)] border border-[color:var(--td-line2)] border-t-4 border-t-[var(--td-ink)] p-5">
          <div className="flex items-center justify-between text-[var(--td-mute)]">
            <span className="td-mono-label text-[10px]">Total Messages</span>
            <MessageSquare className="h-4 w-4 text-[var(--td-ink)]" />
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-[var(--td-ink)] tabular-nums">
            {loadingMessages ? '—' : messages.length}
          </p>
          <p className="mt-1 text-xs text-[var(--td-mute)]">
            Across {channels.length}{' '}
            {channels.length === 1 ? 'channel' : 'channels'}
          </p>
        </div>

        <div className="bg-[var(--td-card)] border border-[color:var(--td-line2)] border-t-4 border-t-[var(--td-soft)] p-5">
          <div className="flex items-center justify-between text-[var(--td-mute)]">
            <span className="td-mono-label text-[10px]">
              Cloud Storage Used
            </span>
            <HardDrive className="h-4 w-4 text-[var(--td-mute)]" />
          </div>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-[var(--td-ink)] tabular-nums">
            {metrics.storageMb.toFixed(2)}{' '}
            <span className="text-base font-normal text-[var(--td-mute)]">
              / {STORAGE_QUOTA_MB} MB
            </span>
          </p>
          <div className="mt-2 h-1.5 w-full bg-[var(--td-page)] border border-[color:var(--td-line)] overflow-hidden">
            <div
              className="h-full bg-[var(--td-red)] transition-all"
              style={{ width: `${metrics.storagePct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Visual Breakdown Charts (Workflow + Priority) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Task Workflow Distribution */}
        <div className="bg-[var(--td-card)] border border-[color:var(--td-line2)] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[color:var(--td-line)] pb-3">
            <div>
              <p className="td-mono-label text-[10px] text-[var(--td-mute)]">
                Kanban Stages
              </p>
              <h2 className="mt-1 text-base font-semibold text-[var(--td-ink)]">
                Task Workflow Distribution
              </h2>
            </div>
            <span className="td-mono-label text-[10px] text-[var(--td-mute)]">
              {metrics.totalTasks} total
            </span>
          </div>

          <div className="space-y-3.5">
            {workflowBars.map((item) => {
              const pct =
                metrics.totalTasks > 0
                  ? Math.round((item.count / metrics.totalTasks) * 100)
                  : 0
              return (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--td-ink)]">
                      {item.label}
                    </span>
                    <span className="font-mono text-[var(--td-mute)]">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-[var(--td-page)] border border-[color:var(--td-line)] overflow-hidden">
                    <div
                      className={`h-full ${item.color} transition-all`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Priority Breakdown */}
        <div className="bg-[var(--td-card)] border border-[color:var(--td-line2)] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-[color:var(--td-line)] pb-3">
            <div>
              <p className="td-mono-label text-[10px] text-[var(--td-mute)]">
                Urgency Mix
              </p>
              <h2 className="mt-1 text-base font-semibold text-[var(--td-ink)]">
                Priority Breakdown
              </h2>
            </div>
            <span className="td-mono-label text-[10px] text-[var(--td-red-ink)]">
              {metrics.openHighCount} open high
            </span>
          </div>

          <div className="space-y-3.5">
            {priorityBars.map((item) => {
              const pct =
                metrics.totalTasks > 0
                  ? Math.round((item.count / metrics.totalTasks) * 100)
                  : 0
              return (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--td-ink)]">
                      {item.label} Priority
                    </span>
                    <span className="font-mono text-[var(--td-mute)]">
                      {item.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-[var(--td-page)] border border-[color:var(--td-line)] overflow-hidden">
                    <div
                      className={`h-full ${item.color} transition-all`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Team Activity Breakdown */}
      <div className="bg-[var(--td-card)] border border-[color:var(--td-line2)] overflow-x-auto">
        <div className="px-5 py-4 border-b border-[color:var(--td-line)] flex items-center justify-between">
          <div>
            <p className="td-mono-label text-[10px] text-[var(--td-mute)]">
              Member Contributions
            </p>
            <h2 className="mt-1 text-base font-semibold text-[var(--td-ink)]">
              Team Activity Breakdown
            </h2>
          </div>
          <span className="td-mono-label text-[10px] text-[var(--td-mute)]">
            {members.length} active members
          </span>
        </div>

        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[color:var(--td-line2)] bg-[var(--td-page)]/60">
              <th className="py-3 px-4 td-mono-label text-[10px] text-[var(--td-mute)] font-medium">
                Member
              </th>
              <th className="py-3 px-4 td-mono-label text-[10px] text-[var(--td-mute)] font-medium">
                Role
              </th>
              <th className="py-3 px-4 td-mono-label text-[10px] text-[var(--td-mute)] font-medium">
                Tasks Assigned
              </th>
              <th className="py-3 px-4 td-mono-label text-[10px] text-[var(--td-mute)] font-medium">
                Messages Sent
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[color:var(--td-line)] text-sm">
            {metrics.memberActivity.map((member) => {
              const taskPct = Math.round(
                (member.tasksAssigned / maxMemberTasks) * 100,
              )
              const msgPct = Math.round(
                (member.messagesSent / maxMemberMessages) * 100,
              )
              return (
                <tr key={member.id} className="hover:bg-[var(--td-page)]/35">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-[3px] bg-[var(--td-box)] text-[var(--td-box-ink)] text-xs font-semibold flex items-center justify-center shrink-0">
                        {member.initials}
                      </div>
                      <span className="font-medium text-[var(--td-ink)]">
                        {member.name}
                      </span>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <RoleBadge role={member.role} />
                  </td>

                  <td className="py-3.5 px-4 min-w-[160px]">
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2 bg-[var(--td-page)] border border-[color:var(--td-line)] overflow-hidden">
                        <div
                          className="h-full bg-[var(--td-ink)]"
                          style={{
                            width: `${member.tasksAssigned > 0 ? Math.max(8, taskPct) : 0}%`,
                          }}
                        />
                      </div>
                      <span className="font-mono text-xs text-[var(--td-ink)] w-6 text-right">
                        {member.tasksAssigned}
                      </span>
                    </div>
                  </td>

                  <td className="py-3.5 px-4 min-w-[160px]">
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2 bg-[var(--td-page)] border border-[color:var(--td-line)] overflow-hidden">
                        <div
                          className="h-full bg-[var(--td-red)]"
                          style={{
                            width: `${member.messagesSent > 0 ? Math.max(8, msgPct) : 0}%`,
                          }}
                        />
                      </div>
                      <span className="font-mono text-xs text-[var(--td-ink)] w-6 text-right">
                        {loadingMessages ? '—' : member.messagesSent}
                      </span>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Interactive SyncSpace AI Co-Pilot Card */}
      <section className="bg-[var(--td-card)] border border-[color:var(--td-line2)]">
        <div className="px-5 py-4 border-b border-[color:var(--td-line2)] bg-[var(--td-peach)]/25 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 bg-[var(--td-red)] text-white flex items-center justify-center shrink-0">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <p className="td-mono-label text-[10px] text-[var(--td-red-ink)]">
                Interactive Intelligence
              </p>
              <h2 className="text-base sm:text-lg font-semibold text-[var(--td-ink)]">
                SyncSpace AI Co-Pilot
              </h2>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleGenerateSprintBrief}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[var(--td-box)] text-[var(--td-box-ink)] hover:bg-[var(--td-red)] transition-colors td-mono-label text-[10px]"
            >
              <FileText className="h-3.5 w-3.5" />
              Generate Sprint Brief
            </button>

            <button
              type="button"
              onClick={handleDetectBottlenecks}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[color:var(--td-line2)] bg-[var(--td-card)] text-[var(--td-ink)] hover:border-[var(--td-red)] hover:text-[var(--td-red-ink)] transition-colors td-mono-label text-[10px]"
            >
              <Activity className="h-3.5 w-3.5" />
              Detect Bottlenecks
            </button>
          </div>
        </div>

        <div className="p-5 space-y-6">
          {aiError && (
            <div
              role="alert"
              className="p-3.5 border border-[color:var(--td-red)] bg-[var(--td-peach)]/40 text-xs text-[var(--td-red-ink)] flex items-start gap-2.5"
            >
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{aiError}</span>
            </div>
          )}

          {/* Sprint Brief Output */}
          {sprintBrief && (
            <div className="p-4 bg-[var(--td-page)] border border-[color:var(--td-line2)] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--td-line)] pb-2.5">
                <span className="td-mono-label text-[10px] text-[var(--td-ink)]">
                  Executive Sprint Brief · {sprintBrief.workspaceName}
                </span>
                <span className="td-mono-label text-[10px] text-[var(--td-green)]">
                  Live Snapshot
                </span>
              </div>
              <p className="text-sm font-medium text-[var(--td-ink)]">
                {sprintBrief.healthLabel}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="p-3 bg-[var(--td-card)] border border-[color:var(--td-line)]">
                  <p className="td-mono-label text-[9px] text-[var(--td-mute)]">
                    Completion
                  </p>
                  <p className="mt-1 font-semibold text-[var(--td-ink)]">
                    {sprintBrief.completionRate}% ({sprintBrief.doneCount}/
                    {sprintBrief.totalTasks})
                  </p>
                </div>
                <div className="p-3 bg-[var(--td-card)] border border-[color:var(--td-line)]">
                  <p className="td-mono-label text-[9px] text-[var(--td-mute)]">
                    Top Active Channel
                  </p>
                  <p className="mt-1 font-semibold text-[var(--td-ink)]">
                    {sprintBrief.topChannelLabel} ({sprintBrief.topChannelCount}{' '}
                    msgs)
                  </p>
                </div>
                <div className="p-3 bg-[var(--td-card)] border border-[color:var(--td-line)]">
                  <p className="td-mono-label text-[9px] text-[var(--td-mute)]">
                    Vault Storage
                  </p>
                  <p className="mt-1 font-semibold text-[var(--td-ink)]">
                    {sprintBrief.storageMb} MB ({sprintBrief.fileCount} files)
                  </p>
                </div>
                <div className="p-3 bg-[var(--td-card)] border border-[color:var(--td-line)]">
                  <p className="td-mono-label text-[9px] text-[var(--td-mute)]">
                    Priority Alert
                  </p>
                  <p className="mt-1 font-semibold text-[var(--td-red-ink)]">
                    {sprintBrief.openHighCount > 0
                      ? `${sprintBrief.openHighCount} open high-priority`
                      : 'All high-priority resolved'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Bottleneck Detection Output */}
          {bottlenecks && (
            <div className="space-y-2.5">
              <p className="td-mono-label text-[10px] text-[var(--td-mute)]">
                Bottleneck Scan Results
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {bottlenecks.map((item) => (
                  <div
                    key={item.title}
                    className={`p-4 border ${
                      item.severity === 'high'
                        ? 'border-[color:var(--td-red)] bg-[var(--td-peach)]/30'
                        : item.severity === 'ok'
                          ? 'border-[color:var(--td-line2)] bg-[var(--td-mint)]/45'
                          : 'border-[color:var(--td-line2)] bg-[var(--td-page)]'
                    } flex items-start gap-3`}
                  >
                    {item.severity === 'ok' ? (
                      <CheckCircle2 className="h-4 w-4 text-[var(--td-mint-ink)] shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle
                        className={`h-4 w-4 shrink-0 mt-0.5 ${
                          item.severity === 'high'
                            ? 'text-[var(--td-red)]'
                            : 'text-[#d97706]'
                        }`}
                      />
                    )}
                    <div>
                      <p className="text-xs font-semibold text-[var(--td-ink)]">
                        {item.title}
                      </p>
                      <p className="mt-1 text-xs text-[var(--td-mute)] leading-relaxed">
                        {item.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* AI Task Suggester & Auto-Add */}
          <div className="pt-4 border-t border-[color:var(--td-line)] space-y-4">
            <div>
              <p className="td-mono-label text-[10px] text-[var(--td-mute)]">
                AI Task Suggester &amp; Auto-Add
              </p>
              <p className="mt-1 text-xs text-[var(--td-mute)]">
                Describe a sprint objective and insert generated deliverables
                directly into your Kanban board.
              </p>
            </div>

            <form
              onSubmit={handleSuggestTasks}
              className="flex flex-col sm:flex-row gap-3"
            >
              <input
                type="text"
                value={goalInput}
                onChange={(e) => {
                  setGoalInput(e.target.value)
                  if (aiError) setAiError('')
                }}
                placeholder='e.g. "Prepare final demo" or "Fix mobile UI"'
                aria-label="Sprint goal for AI task suggestions"
                className="flex-1 px-3.5 py-2.5 text-sm bg-[var(--td-page)]/60 border border-[color:var(--td-line2)] text-[var(--td-ink)] placeholder:text-[var(--td-soft)] focus:outline-none focus:border-[var(--td-red)]"
              />
              <button
                type="submit"
                className="px-5 py-2.5 bg-[var(--td-red)] hover:bg-[var(--td-red-ink)] text-white td-mono-label text-xs shrink-0 transition-colors"
              >
                Suggest Tasks
              </button>
            </form>

            {suggestions.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {suggestions.map((item) => {
                  const isAdded = Boolean(addedKeys[item.key])
                  const isAdding = addingKey === item.key
                  return (
                    <div
                      key={item.key}
                      className="bg-[var(--td-page)] border border-[color:var(--td-line2)] p-4 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="mb-2">
                          <PriorityBadge priority={item.priority} />
                        </div>
                        <h3 className="text-sm font-semibold text-[var(--td-ink)] leading-snug">
                          {item.title}
                        </h3>
                        <p className="mt-1.5 text-xs text-[var(--td-mute)] leading-relaxed">
                          {item.description}
                        </p>
                      </div>

                      <button
                        type="button"
                        disabled={isAdded || isAdding}
                        onClick={() => handleAddSuggestedTask(item)}
                        className={`w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 td-mono-label text-[10px] border transition-colors ${
                          isAdded
                            ? 'bg-[var(--td-mint)] border-[color:var(--td-line2)] text-[var(--td-mint-ink)]'
                            : 'bg-[var(--td-card)] border-[color:var(--td-line2)] text-[var(--td-ink)] hover:border-[var(--td-red)] hover:bg-[var(--td-red)] hover:text-white'
                        } disabled:opacity-75`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            Added to Kanban
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            {isAdding ? 'Adding...' : 'Add to Kanban'}
                          </>
                        )}
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
