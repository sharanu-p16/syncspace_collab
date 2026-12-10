import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, Hash, MessageSquare, Send, Trash2 } from 'lucide-react'
import { supabase } from '../../lib/supabaseClient'
import {
  cleanChannelName,
  formatTimeLabel,
  getInitials,
  normaliseRole,
} from '../../lib/workspaceHelpers'
import { RoleBadge } from '../ui/WorkspaceUI'

export default function ChatPanel({
  workspaceId,
  channel,
  members,
  currentRole,
  currentUser,
}) {
  const channelId = channel?.id || ''
  const [messagesState, setMessagesState] = useState({
    channelId: null,
    items: [],
    loading: Boolean(channelId),
    error: '',
  })
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const [actionError, setActionError] = useState('')
  const [deletingId, setDeletingId] = useState(null)
  const feedRef = useRef(null)

  const membersByUserId = useMemo(() => {
    const map = {}
    ;(members || []).forEach((m) => {
      map[m.user_id] = m
    })
    return map
  }, [members])

  useEffect(() => {
    if (!supabase || !channelId) return undefined

    let active = true

    const loadMessages = async () => {
      try {
        const { data, error } = await supabase
          .from('messages')
          .select('id, channel_id, workspace_id, sender_id, content, created_at')
          .eq('channel_id', channelId)
          .order('created_at', { ascending: true })

        if (!active) return
        if (error) {
          setMessagesState({
            channelId,
            items: [],
            loading: false,
            error: error.message || 'Unable to load channel messages.',
          })
          return
        }

        setMessagesState({
          channelId,
          items: data || [],
          loading: false,
          error: '',
        })
      } catch {
        if (active) {
          setMessagesState({
            channelId,
            items: [],
            loading: false,
            error: 'Unable to load channel messages.',
          })
        }
      }
    }

    loadMessages()

    const realtimeChannel = supabase
      .channel(`messages-room-${channelId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `channel_id=eq.${channelId}`,
        },
        (payload) => {
          if (!active || !payload.new) return
          setMessagesState((prev) => {
            if (prev.channelId !== channelId) return prev
            if (prev.items.some((m) => m.id === payload.new.id)) return prev
            return {
              ...prev,
              items: [...prev.items, payload.new],
            }
          })
        },
      )
      .on(
        'postgres_changes',
        {
          event: 'DELETE',
          schema: 'public',
          table: 'messages',
          filter: `channel_id=eq.${channelId}`,
        },
        (payload) => {
          if (!active || !payload.old?.id) return
          setMessagesState((prev) => {
            if (prev.channelId !== channelId) return prev
            return {
              ...prev,
              items: prev.items.filter((m) => m.id !== payload.old.id),
            }
          })
        },
      )
      .subscribe()

    return () => {
      active = false
      supabase.removeChannel(realtimeChannel)
    }
  }, [channelId])

  const isLoading =
    Boolean(channelId) &&
    (messagesState.channelId !== channelId || messagesState.loading)
  const messages =
    messagesState.channelId === channelId ? messagesState.items : []
  const loadError =
    messagesState.channelId === channelId ? messagesState.error : ''

  useEffect(() => {
    if (!feedRef.current) return
    feedRef.current.scrollTop = feedRef.current.scrollHeight
  }, [messages.length, channelId])

  const canDeleteMessage = (msg) => {
    const role = normaliseRole(currentRole)
    if (role === 'owner' || role === 'admin') return true
    return msg.sender_id === currentUser.id
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setActionError('')
    const trimmed = draft.trim()
    if (!trimmed || !channelId || !supabase) return

    setSending(true)
    try {
      const { data, error } = await supabase
        .from('messages')
        .insert({
          channel_id: channelId,
          workspace_id: workspaceId,
          sender_id: currentUser.id,
          content: trimmed,
        })
        .select('id, channel_id, workspace_id, sender_id, content, created_at')
        .single()

      if (error) {
        setActionError(error.message || 'Unable to send message.')
        return
      }

      if (data) {
        setMessagesState((prev) => {
          if (prev.channelId !== channelId) return prev
          if (prev.items.some((m) => m.id === data.id)) return prev
          return {
            ...prev,
            items: [...prev.items, data],
          }
        })
      }
      setDraft('')
    } catch {
      setActionError('Unable to send message right now. Please try again.')
    } finally {
      setSending(false)
    }
  }

  const handleDelete = async (messageId) => {
    if (!supabase) return
    setActionError('')
    setDeletingId(messageId)
    try {
      const { error } = await supabase
        .from('messages')
        .delete()
        .eq('id', messageId)

      if (error) {
        setActionError(error.message || 'Unable to delete message.')
        return
      }

      setMessagesState((prev) => ({
        ...prev,
        items: prev.items.filter((m) => m.id !== messageId),
      }))
    } catch {
      setActionError('Unable to delete message right now.')
    } finally {
      setDeletingId(null)
    }
  }

  if (!channel) {
    return (
      <div className="bg-[var(--td-card)] border border-[color:var(--td-line2)] p-8 text-center">
        <p className="td-mono-label text-[var(--td-mute)]">No Channel Selected</p>
      </div>
    )
  }

  const channelLabel = cleanChannelName(channel.name)

  return (
    <div className="flex flex-col h-full min-h-[calc(100vh-11rem)] bg-[var(--td-card)] border border-[color:var(--td-line2)]">
      {/* Channel Banner */}
      <div className="px-5 py-3.5 border-b border-[color:var(--td-line)] flex flex-wrap items-center justify-between gap-2 bg-[var(--td-page)]/40">
        <div className="flex items-center gap-2 min-w-0">
          <Hash className="h-4 w-4 text-[var(--td-red)] shrink-0" />
          <span className="font-semibold text-sm text-[var(--td-ink)]">
            {channelLabel}
          </span>
          {channel.description && (
            <span className="hidden sm:inline text-xs text-[var(--td-mute)] truncate">
              — {channel.description}
            </span>
          )}
        </div>
        <span className="td-mono-label text-[10px] text-[var(--td-mute)] flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--td-green)]" />
          {messages.length} {messages.length === 1 ? 'message' : 'messages'}
        </span>
      </div>

      {/* Inline Error Alert */}
      {(loadError || actionError) && (
        <div
          role="alert"
          className="mx-4 mt-3 p-3 border border-[color:var(--td-red)] bg-[var(--td-peach)]/40 text-xs text-[var(--td-red-ink)] flex items-start gap-2"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{actionError || loadError}</span>
        </div>
      )}

      {/* Messages Feed */}
      <div
        ref={feedRef}
        className="flex-1 overflow-y-auto divide-y divide-[color:var(--td-line)] max-h-[60vh]"
      >
        {isLoading ? (
          <div className="p-6 space-y-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-start gap-3.5">
                <div className="h-9 w-9 bg-[var(--td-line)] shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-40 bg-[var(--td-line)]" />
                  <div className="h-4 w-3/4 bg-[var(--td-line)]" />
                </div>
              </div>
            ))}
          </div>
        ) : messages.length === 0 ? (
          <div className="py-16 px-6 text-center">
            <div className="mx-auto h-10 w-10 border border-[color:var(--td-line2)] bg-[var(--td-page)] flex items-center justify-center text-[var(--td-mute)] mb-3">
              <MessageSquare className="h-4 w-4" />
            </div>
            <p className="text-sm font-medium text-[var(--td-ink)]">
              No messages in #{channelLabel} yet
            </p>
            <p className="mt-1 text-xs text-[var(--td-mute)]">
              Post the first update below to start collaborating in real time.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const member = membersByUserId[msg.sender_id]
            const isSelf = msg.sender_id === currentUser.id
            const senderName =
              member?.name || (isSelf ? currentUser.name : 'Team Member')
            const senderInitials =
              member?.initials ||
              (isSelf
                ? currentUser.initials
                : getInitials(senderName, ''))
            const senderRole =
              member?.role || (isSelf ? currentRole : 'member')
            const allowDelete = canDeleteMessage(msg)

            return (
              <div
                key={msg.id}
                className="px-5 py-4 flex items-start gap-3.5 hover:bg-[var(--td-page)]/35 transition-colors group"
              >
                <div className="h-9 w-9 rounded-[3px] bg-[var(--td-box)] text-[var(--td-box-ink)] text-xs font-semibold flex items-center justify-center shrink-0">
                  {senderInitials}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-[var(--td-ink)]">
                        {senderName}
                      </span>
                      <RoleBadge role={senderRole} />
                      <span className="text-[11px] font-mono text-[var(--td-soft)]">
                        {formatTimeLabel(msg.created_at)}
                      </span>
                    </div>

                    {allowDelete && (
                      <button
                        type="button"
                        disabled={deletingId === msg.id}
                        onClick={() => handleDelete(msg.id)}
                        title="Delete message"
                        aria-label={`Delete message from ${senderName}`}
                        className="p-1.5 text-[var(--td-soft)] hover:text-[var(--td-red-ink)] disabled:opacity-40 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  <p className="mt-1.5 text-sm text-[var(--td-ink)]/90 leading-relaxed break-words">
                    {msg.content}
                  </p>
                </div>
              </div>
            )
          })
        )}
      </div>

      {/* Message Composer */}
      <form
        onSubmit={handleSubmit}
        className="p-4 border-t border-[color:var(--td-line2)] bg-[var(--td-page)]/45 flex items-center gap-3"
      >
        <input
          type="text"
          disabled={sending}
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value)
            if (actionError) setActionError('')
          }}
          placeholder={`Message #${channelLabel}...`}
          aria-label={`Message #${channelLabel}`}
          className="flex-1 px-3.5 py-2.5 text-sm bg-[var(--td-card)] border border-[color:var(--td-line2)] text-[var(--td-ink)] placeholder:text-[var(--td-soft)] focus:outline-none focus:border-[var(--td-red)] transition-colors disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={sending || !draft.trim()}
          className="inline-flex items-stretch h-[42px] td-mono-label text-white shrink-0 group disabled:opacity-60 disabled:pointer-events-none"
        >
          <span className="flex items-center gap-2 px-4 bg-[var(--td-red)] group-hover:bg-[var(--td-red-ink)] transition-colors">
            <span className="hidden sm:inline">
              {sending ? 'Sending...' : 'Send'}
            </span>
            <Send className="h-3.5 w-3.5" />
          </span>
        </button>
      </form>
    </div>
  )
}
