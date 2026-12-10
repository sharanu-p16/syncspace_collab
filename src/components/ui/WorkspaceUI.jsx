import { useEffect } from 'react'
import { X } from 'lucide-react'
import { formatRole } from '../../lib/workspaceHelpers'

export function SyncSpaceMark({ size = 22, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`text-[var(--td-red)] shrink-0 ${className}`}
    >
      <rect x="2" y="2" width="9" height="9" rx="1.6" fill="currentColor" />
      <rect x="13" y="13" width="9" height="9" rx="1.6" fill="currentColor" />
      <rect
        x="2"
        y="13"
        width="9"
        height="9"
        rx="1.6"
        fill="currentColor"
        opacity=".42"
      />
      <path
        d="M17.5 2.6l4.9 4.9-4.9 4.9-4.9-4.9z"
        fill="currentColor"
        opacity=".75"
      />
    </svg>
  )
}

const ROLE_STYLES = {
  Owner: 'bg-[var(--td-red)] text-white',
  Admin: 'bg-[var(--td-box)] text-[var(--td-box-ink)]',
  Member: 'bg-[var(--td-mint)] text-[var(--td-mint-ink)]',
}

export function RoleBadge({ role }) {
  const label = formatRole(role)
  const badgeStyle =
    ROLE_STYLES[label] ||
    'bg-[var(--td-page)] border border-[color:var(--td-line2)] text-[var(--td-mute)]'
  return (
    <span
      className={`td-mono-label inline-flex items-center px-2 py-0.5 text-[10px] leading-tight ${badgeStyle}`}
    >
      {label}
    </span>
  )
}

const PRIORITY_STYLES = {
  high: {
    label: 'High',
    cls: 'bg-[var(--td-red)] text-white',
  },
  medium: {
    label: 'Medium',
    cls: 'bg-[var(--td-peach)] text-[var(--td-ink)]',
  },
  low: {
    label: 'Low',
    cls: 'bg-[var(--td-page)] border border-[color:var(--td-line2)] text-[var(--td-mute)]',
  },
}

export function PriorityBadge({ priority }) {
  const cfg = PRIORITY_STYLES[priority] || PRIORITY_STYLES.low
  return (
    <span
      className={`td-mono-label inline-flex items-center px-2 py-0.5 text-[10px] leading-tight ${cfg.cls}`}
    >
      {cfg.label}
    </span>
  )
}

export function ModalShell({ eyebrow, title, onClose, children }) {
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#17140f]/60"
      role="dialog"
      aria-modal="true"
      aria-labelledby="syncspace-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="w-full max-w-md bg-[var(--td-card)] border border-[color:var(--td-line2)] shadow-[0_30px_60px_-20px_rgba(23,20,15,0.45)]">
        <div className="px-5 py-3.5 border-b border-[color:var(--td-line)] flex items-center justify-between">
          <span className="td-mono-label text-[var(--td-mute)]">{eyebrow}</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 text-[var(--td-mute)] hover:text-[var(--td-ink)] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          <h2
            id="syncspace-modal-title"
            className="text-xl font-medium tracking-tight text-[var(--td-ink)] mb-4"
          >
            {title}
          </h2>
          {children}
        </div>
      </div>
    </div>
  )
}
