import * as React from 'react'
import { Link } from 'react-router-dom'

/* SyncSpace — Team Collaboration Platform landing page.
   Editorial SaaS design system:
   a warm cream page (#f5f1e8) inside a vermilion frame (#e5452b), with an opening
   tile preloader, perspective hero + interactive workspace queue, scrolling pillar
   marquee, scroll-inked problem statement, self-drawing architecture diagram across
   core modules, four drawn-icon RBAC role columns, hatched metric curve, accordion
   FAQ, pointer-reactive closing call to action, and structured footer. */

const SANS = '"Inter","Helvetica Neue",Helvetica,Arial,system-ui,sans-serif'
const MONO = 'ui-monospace,"JetBrains Mono","SF Mono",Menlo,Consolas,monospace'

const useIso =
  typeof window !== 'undefined' ? React.useLayoutEffect : React.useEffect

// #region motion
function clamp01(x) {
  return x < 0 ? 0 : x > 1 ? 1 : x
}

function damp(cur, target, dt, tau) {
  return cur + (target - cur) * (1 - Math.exp(-dt / tau))
}

function readProgress(top, bottom, vh) {
  const start = vh * 0.9
  const end = vh * 0.55
  const span = start - end + (bottom - top)
  return clamp01((start - top) / span)
}

function wordInk(p, i, n) {
  return clamp01(p * (n + 4) - i)
}

const PRE_MIN = 2.4

function preTarget(t, ready) {
  const k = clamp01(t / PRE_MIN)
  const e = 1 - Math.pow(1 - k, 2.2)
  return ready ? e : Math.min(e, 0.86)
}

function preCount(p) {
  const n = Math.round(clamp01(p) * 100)
  return (n < 10 ? '00' : n < 100 ? '0' : '') + n
}

function easeOut(t) {
  const u = 1 - clamp01(t)
  return 1 - u * u * u
}

function queueStates(k) {
  const p = ((k % 3) + 3) % 3
  return p === 0
    ? ['done', 'done', 'flag', 'wait']
    : p === 1
      ? ['done', 'done', 'work', 'wait']
      : ['done', 'done', 'done', 'work']
}

function signOff(k) {
  return ((k % 3) + 3) % 3 === 0 ? k + 1 : k
}

function stepFill(p, i, n) {
  return clamp01(p * n - i)
}

function activeSection(tops, vh) {
  let a = -1
  for (let i = 0; i < tops.length; i++) if (tops[i] <= vh * 0.4) a = i
  return a
}

function connector(x1, y1, x2, y2, vertical) {
  const r = (n) => Math.round(n * 10) / 10
  if (vertical) {
    const m = (y2 - y1) / 2
    return (
      'M' +
      r(x1) +
      ' ' +
      r(y1) +
      'C' +
      r(x1) +
      ' ' +
      r(y1 + m) +
      ' ' +
      r(x2) +
      ' ' +
      r(y2 - m) +
      ' ' +
      r(x2) +
      ' ' +
      r(y2)
    )
  }
  const m = (x2 - x1) / 2
  return (
    'M' +
    r(x1) +
    ' ' +
    r(y1) +
    'C' +
    r(x1 + m) +
    ' ' +
    r(y1) +
    ' ' +
    r(x2 - m) +
    ' ' +
    r(y2) +
    ' ' +
    r(x2) +
    ' ' +
    r(y2)
  )
}

function hatch(n) {
  const out = []
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    out.push(
      0.04 + (0.92 * (Math.exp(3.1 * t) - 1)) / (Math.exp(3.1) - 1),
    )
  }
  return out
}
// #endregion

const reduced = () =>
  typeof window !== 'undefined' &&
  !!window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* ---------------------------------------------------------------- icons */

function Mark({ size = 22 }) {
  return (
    <svg
      className="td-mark"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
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

function Arrow() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path
        d="M1.5 6h8.2M6.6 2.6L10 6 6.6 9.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function Check() {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
      <path
        className="td-tick"
        pathLength={1}
        d="M2.4 6.3l2.4 2.3 4.8-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function Glyph({ kind }) {
  const p = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.4,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  }
  if (kind === 'channel') {
    return (
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
        <path d="M2 2.5h10v7H6.5L3.5 12V9.5H2z" {...p} />
      </svg>
    )
  }
  if (kind === 'board') {
    return (
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
        <rect x="1.5" y="1.5" width="11" height="11" rx="1.5" {...p} />
        <path d="M1.5 5h11M5 5v7.5M9 5v7.5" {...p} />
      </svg>
    )
  }
  if (kind === 'vault') {
    return (
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
        <path d="M3 1.5h5l3 3v8H3z" {...p} />
        <path d="M8 1.5v3h3" {...p} />
      </svg>
    )
  }
  if (kind === 'rbac') {
    return (
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
        <path
          d="M7 1.5l4.5 1.8v3.6c0 2.8-1.9 4.7-4.5 5.6C4.4 11.6 2.5 9.7 2.5 6.9V3.3L7 1.5z"
          {...p}
        />
      </svg>
    )
  }
  if (kind === 'sync') {
    return (
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
        <path d="M1.5 11c3 0 3.5-8 6-8s2.5 4 5 4" {...p} />
      </svg>
    )
  }
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      <path d="M2 7.5l3.2 3L12 3.5" {...p} />
    </svg>
  )
}

/* -------------------------------------------------------------- content */

const NAV = [
  ['Modules', '#td-flow'],
  ['Roles', '#td-steps'],
  ['Architecture', '#td-numbers'],
  ['Questions', '#td-faq'],
]

const QUEUE = [
  {
    tag: '#general · Realtime',
    title: 'Channel broadcast in #engineering',
    sub: { done: 'Synchronised · PostgreSQL + Supabase Realtime' },
  },
  {
    tag: 'Kanban Board · Done',
    title: 'Move API schema review to Done',
    sub: { done: 'Completed · To Do → In Progress → Done' },
  },
  {
    tag: 'File Vault · Authorisation',
    title: 'Approve Release_Brief_v2.pdf upload',
    sub: {
      flag: 'Awaiting Workspace Admin sign-off',
      work: 'Verifying Supabase Storage bucket policy',
      done: 'Approved · indexed in PostgreSQL files',
    },
  },
  {
    tag: 'Role Governance · To Do',
    title: 'Configure Member permissions for Sprint',
    sub: {
      wait: 'Queued in To Do column',
      work: 'In progress · updating workspace_members',
    },
  },
]

const PILLARS = [
  '#general',
  '#engineering',
  'Kanban To Do',
  'In Progress',
  'Done Column',
  'Cloud File Vault',
  'PostgreSQL RLS',
  'Supabase Realtime',
]

const STATEMENT =
  'Distributed teams lose hours across scattered chats, untracked tasks, and misplaced files. SyncSpace organises real-time team channels, collaborative Kanban boards, and governed cloud storage into one calm workspace.'

const LEFT = [
  {
    kind: 'channel',
    tag: 'Channel Stream',
    title: '#general & #engineering threads',
  },
  {
    kind: 'board',
    tag: 'Task Workflow',
    title: 'To Do, In Progress & Done cards',
  },
  {
    kind: 'vault',
    tag: 'Storage Asset',
    title: 'Team documents & release specs',
  },
]

const RIGHT = [
  {
    kind: 'channel',
    title: 'Real-Time Channels',
    sub: 'PostgreSQL + Supabase Realtime',
  },
  {
    kind: 'board',
    title: 'Kanban Task Board',
    sub: 'Assignees, priorities & stages',
  },
  {
    kind: 'vault',
    title: 'Cloud File Vault',
    sub: 'Supabase Storage + metadata',
  },
  {
    kind: 'rbac',
    title: 'Role Governance',
    sub: 'RBAC + PostgreSQL RLS rules',
  },
]

const ROLES = [
  {
    label: '01 / Owner',
    title: 'Workspace Owner',
    body: 'Full workspace control across every channel, task board, and file vault. Can promote or demote Admins and permanently delete the workspace.',
  },
  {
    label: '02 / Admin',
    title: 'Workspace Admin',
    body: 'Operational governance across the team. Can create or delete channels, invite or remove Members, and moderate any message, task, or file.',
  },
  {
    label: '03 / Member',
    title: 'Team Member',
    body: 'Core daily collaborator. Can send channel messages, create and move Kanban tasks across workflow columns, upload/download files, and delete own content only.',
  },
  {
    label: '04 / Guest',
    title: 'Guest (Unauthenticated Visitor)',
    body: 'Zero workspace data access. Can only view Landing, Login, and Sign-Up routes, is automatically redirected to /login on protected URLs, and is blocked from all database rows and storage files via PostgreSQL RLS.',
  },
]

const STATS = [
  {
    to: 7,
    suffix: '',
    label:
      'PostgreSQL tables (profiles, workspaces, workspace_members, channels, messages, tasks, files)',
  },
  {
    to: 4,
    suffix: '',
    label: 'RBAC governance tiers from Workspace Owner to blocked Guest',
  },
  {
    to: 3,
    suffix: '',
    label: 'Kanban board workflow columns: To Do, In Progress, and Done',
  },
  {
    to: 100,
    suffix: '%',
    label: 'Protected route enforcement redirecting guests to /login',
  },
]

const FAQ = [
  {
    q: 'How do Real-Time Team Channels work in SyncSpace?',
    a: 'Channels such as #general and #engineering persist messages inside PostgreSQL and stream live updates over Supabase Realtime subscriptions so every authenticated workspace member stays synchronised without refreshing.',
  },
  {
    q: 'How does the Collaborative Kanban Task Board organise work?',
    a: 'Tasks are tracked across three clear workflow columns — To Do, In Progress, and Done — with assignee attribution and priority flags so distributed teams can monitor progress cleanly.',
  },
  {
    q: 'What can each role do under RBAC and PostgreSQL RLS?',
    a: 'Workspace Owners control the workspace and promote or demote Admins; Admins create or delete channels, manage Members, and moderate content; Team Members post messages, manage tasks, share files, and delete their own content only.',
  },
  {
    q: 'What access does an unauthenticated Guest Visitor have?',
    a: 'Zero workspace data access. Guests can only view the Landing, Login, and Sign-Up routes, are automatically redirected to /login on protected URLs, and are blocked from all database rows and Cloud File Vault objects via PostgreSQL RLS.',
  },
]

const FOOT = [
  [
    'Modules',
    [
      ['Real-Time Channels', '#td-flow'],
      ['Kanban Task Board', '#td-flow'],
      ['Cloud File Vault', '#td-flow'],
      ['Role Governance', '#td-steps'],
    ],
  ],
  [
    'Architecture',
    [
      ['Overview', '#td-statement'],
      ['PostgreSQL & RLS', '#td-numbers'],
      ['Questions', '#td-faq'],
    ],
  ],
  [
    'Workspace Access',
    [
      ['Get Started', '/signup'],
      ['Log In', '/login'],
      ['Overview Top', '#td-top'],
    ],
  ],
]

/* ---------------------------------------------------------- small parts */

function Btn({ to, href, children, dark = false, onClick }) {
  const cls = 'td-btn' + (dark ? ' td-btn-dark' : '')
  if (to) {
    return (
      <Link className={cls} to={to} onClick={onClick}>
        <span className="td-btn-l">{children}</span>
        <span className="td-btn-a">
          <Arrow />
        </span>
      </Link>
    )
  }
  return (
    <a className={cls} href={href} onClick={onClick}>
      <span className="td-btn-l">{children}</span>
      <span className="td-btn-a">
        <Arrow />
      </span>
    </a>
  )
}

function CountUp({ to, suffix, run }) {
  const [v, setV] = React.useState(() => (reduced() ? to : 0))
  React.useEffect(() => {
    if (!run || reduced()) return
    let raf = 0
    const t0 = performance.now()
    const tick = (t) => {
      const k = easeOut((t - t0) / 2200)
      setV(Math.round(to * k))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [run, to])
  const displayValue = run && reduced() ? to : v
  return (
    <span className="td-count">
      <span className="td-count-size" aria-hidden="true">
        {to + suffix}
      </span>
      <span className="td-count-val">{displayValue + suffix}</span>
    </span>
  )
}

/* ------------------------------------------------------------ hero room */

function Room() {
  const W = 1440
  const H = 700
  const vx = 720
  const vy = 250
  const frames = [0.16, 0.3, 0.5, 0.76, 1.08]
  const box = (s) => {
    const x0 = vx - vx * s * 1.05
    const x1 = vx + vx * s * 1.05
    const y0 = vy - vy * s * 1.25
    const y1 = vy + (H - vy) * s
    return 'M' + x0 + ' ' + y0 + 'H' + x1 + 'V' + y1 + 'H' + x0 + 'Z'
  }
  const rays = []
  const far = 1.08
  const near = 0.16
  const fx = (s, k) => vx + (k * 2 - 1) * vx * s * 1.05
  for (let k = 0; k <= 8; k++) {
    const t = k / 8
    rays.push(
      'M' +
        fx(near, t) +
        ' ' +
        (vy + (H - vy) * near) +
        'L' +
        fx(far, t) +
        ' ' +
        (vy + (H - vy) * far),
    )
  }
  for (const c of [
    [-1, -1],
    [1, -1],
  ]) {
    rays.push(
      'M' +
        (vx + c[0] * vx * near * 1.05) +
        ' ' +
        (vy - vy * near * 1.25) +
        'L' +
        (vx + c[0] * vx * far * 1.05) +
        ' ' +
        (vy - vy * far * 1.25),
    )
  }
  const rungs = [0.24, 0.31, 0.4, 0.51, 0.65, 0.82, 1].map(
    (t) => 'M0 ' + (vy + (H - vy) * t * t) + 'H' + W,
  )
  return (
    <svg
      className="td-room"
      viewBox={'0 0 ' + W + ' ' + H}
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <g className="td-arcs">
        {[240, 380, 540, 720].map((r, i) => (
          <circle
            key={r}
            cx={vx}
            cy={90}
            r={r}
            pathLength={1}
            style={{ '--d': 0.2 + i * 0.12 + 's' }}
          />
        ))}
      </g>
      <g className="td-grid">
        {frames.map((s, i) => (
          <path
            key={s}
            d={box(s)}
            pathLength={1}
            style={{ '--d': 0.3 + i * 0.1 + 's' }}
          />
        ))}
        {rays.map((d, i) => (
          <path
            key={i}
            d={d}
            pathLength={1}
            style={{ '--d': 0.5 + i * 0.04 + 's' }}
          />
        ))}
        {rungs.map((d, i) => (
          <path
            key={d}
            d={d}
            pathLength={1}
            style={{ '--d': 0.7 + i * 0.06 + 's' }}
          />
        ))}
      </g>
    </svg>
  )
}

function Ghost({ variant }) {
  return (
    <div className={'td-ghost td-ghost-' + variant} aria-hidden="true">
      <div className="td-ghost-in">
        <i className="td-ghost-bar" />
        <i className="td-ghost-line" style={{ width: '62%' }} />
        <i className="td-ghost-line" style={{ width: '44%' }} />
        <i className="td-ghost-line" style={{ width: '54%' }} />
        {variant === 1 ? <i className="td-ghost-sq" /> : null}
        {variant === 0 || variant === 3 || variant === 5 ? (
          <i className="td-ghost-glow" />
        ) : null}
        <i className="td-ghost-stand" />
      </div>
    </div>
  )
}

function Queue() {
  const [k, setK] = React.useState(0)
  const [mine, setMine] = React.useState(false)
  const hold = React.useRef(false)
  const card = React.useRef(null)

  React.useEffect(() => {
    if (reduced() || (mine && ((k % 3) + 3) % 3 === 2)) return
    let id = 0
    const waits = queueStates(k)[2] === 'flag'
    const step = () => {
      if (waits && hold.current) {
        id = window.setTimeout(step, 500)
        return
      }
      setK((n) => n + 1)
    }
    id = window.setTimeout(step, 3400)
    return () => window.clearTimeout(id)
  }, [k, mine])

  const st = queueStates(k)
  const flagged = st[2] === 'flag'

  const sign = () => {
    setMine(true)
    setK((n) => (reduced() ? signOff(n) + 1 : signOff(n)))
    card.current?.focus({ preventScroll: true })
  }

  return (
    <div
      ref={card}
      tabIndex={-1}
      className={'td-queue' + (k > 0 ? ' is-live' : '')}
      role="group"
      aria-label="Workspace live activity queue"
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') hold.current = true
      }}
      onPointerLeave={() => {
        hold.current = false
      }}
      onFocus={() => {
        hold.current = true
      }}
      onBlur={() => {
        hold.current = false
      }}
    >
      <div className="td-queue-head">
        <span className="td-mono">
          <i className="td-dot-grey" />
          Workspace queue
        </span>
        <span className="td-mono td-live">
          <i className="td-dot-live" />
          {mine ? 'Authorised by you' : 'Live in #engineering'}
        </span>
      </div>
      <ul className="td-queue-list">
        {QUEUE.map((row, i) => {
          const s = st[i]
          const sub =
            i === 2 && s === 'done' && mine
              ? 'Approved · authorised by you'
              : row.sub[s] ?? ''
          return (
            <li
              key={row.tag}
              className={'td-row td-row-' + s}
              style={{ '--d': 1.15 + i * 0.14 + 's' }}
            >
              <span className="td-row-ic">
                {s === 'done' ? (
                  <Check />
                ) : s === 'flag' ? (
                  <i className="td-flag" />
                ) : s === 'work' ? (
                  <i className="td-spin" />
                ) : (
                  <i className="td-wait" />
                )}
              </span>
              <span className="td-row-tx">
                <span className="td-row-top">
                  <span className="td-mono td-row-tag">{row.tag}</span>
                  {i === 2 ? (
                    <button
                      type="button"
                      className="td-sign td-mono"
                      disabled={!flagged}
                      aria-hidden={flagged ? undefined : true}
                      onClick={sign}
                    >
                      Authorise
                    </button>
                  ) : null}
                </span>
                <span className="td-row-title">{row.title}</span>
                <span className="td-row-sub" key={s}>
                  {sub}
                </span>
              </span>
            </li>
          )
        })}
      </ul>
      <span className="td-sr" role="status">
        {mine && st[2] === 'work' ? 'Authorised. ' + QUEUE[2].sub.work + '.' : ''}
      </span>
    </div>
  )
}

/* -------------------------------------------------------------- diagram */

function Diagram({ onLine }) {
  const box = React.useRef(null)
  const hub = React.useRef(null)
  const lefts = React.useRef([])
  const rights = React.useRef([])
  const [wires, setWires] = React.useState([])
  const [size, setSize] = React.useState({ w: 1000, h: 400 })
  const [hot, setHot] = React.useState('')
  const uid = React.useId().replace(/[^a-zA-Z0-9]/g, '')

  useIso(() => {
    const el = box.current
    if (!el) return
    const at = (n) => {
      let x = 0
      let y = 0
      let c = n
      while (c && c !== el) {
        x += c.offsetLeft
        y += c.offsetTop
        c = c.offsetParent
      }
      return {
        left: x,
        top: y,
        right: x + n.offsetWidth,
        bottom: y + n.offsetHeight,
        width: n.offsetWidth,
        height: n.offsetHeight,
      }
    }
    const measure = () => {
      const b = { left: 0, top: 0, width: el.offsetWidth, height: el.offsetHeight }
      const h = hub.current ? at(hub.current) : null
      if (!h || b.width < 10) return
      const firstL = lefts.current[0] ? at(lefts.current[0]) : null
      const vertical = !firstL || firstL.right > h.left
      const out = []
      lefts.current.forEach((n, i) => {
        if (!n) return
        const r = at(n)
        const d = vertical
          ? connector(
              r.left + r.width / 2 - b.left,
              r.bottom - b.top,
              h.left + h.width / 2 - b.left,
              h.top - b.top,
              true,
            )
          : connector(
              r.right - b.left,
              r.top + r.height / 2 - b.top,
              h.left - b.left,
              h.top + h.height / 2 - b.top,
              false,
            )
        out.push({
          id: 'L' + i,
          d,
          delay: i * 0.12,
          px: vertical ? r.left + r.width / 2 : r.right,
          py: vertical ? r.bottom : r.top + r.height / 2,
        })
      })
      rights.current.forEach((n, i) => {
        if (!n) return
        const r = at(n)
        const d = vertical
          ? connector(
              h.left + h.width / 2 - b.left,
              h.bottom - b.top,
              r.left + r.width / 2 - b.left,
              r.top - b.top,
              true,
            )
          : connector(
              h.right - b.left,
              h.top + h.height / 2 - b.top,
              r.left - b.left,
              r.top + r.height / 2 - b.top,
              false,
            )
        out.push({
          id: 'R' + i,
          d,
          delay: 0.55 + i * 0.12,
          px: vertical ? r.left + r.width / 2 : r.left,
          py: vertical ? r.top : r.top + r.height / 2,
        })
      })
      setSize({ w: Math.round(b.width), h: Math.round(b.height) })
      let top = 0
      let c = el
      const sec = el.closest('.td-flow')
      while (c && c !== sec) {
        top += c.offsetTop
        c = c.offsetParent
      }
      onLine(vertical || !sec ? -1 : Math.round(top + h.top + h.height / 2))
      setWires(out)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [onLine])

  return (
    <div
      className="td-diagram"
      data-r=""
      ref={box}
      onPointerLeave={() => setHot('')}
    >
      <svg
        className="td-wires"
        width={size.w}
        height={size.h}
        viewBox={'0 0 ' + size.w + ' ' + size.h}
        aria-hidden="true"
      >
        {wires.map((w) => (
          <path
            key={w.id}
            id={uid + w.id}
            d={w.d}
            pathLength={1}
            className={'td-wire' + (hot === w.id ? ' is-hot' : '')}
            style={{ '--d': 0.35 + w.delay + 's' }}
          />
        ))}
        {wires.map((w) => (
          <circle
            key={w.id}
            className="td-port"
            cx={w.px}
            cy={w.py}
            r="3.5"
            style={{ '--d': 1.2 + w.delay + 's' }}
          />
        ))}
        <g className="td-pulses">
          {wires.map((w, i) => (
            <circle key={w.id} r="3">
              <animateMotion
                dur="2.8s"
                begin={(w.id[0] === 'L' ? 1.4 : 2.6) + (i % 4) * 0.35 + 's'}
                repeatCount="indefinite"
                keyPoints="0;1"
                keyTimes="0;1"
                calcMode="spline"
                keySplines=".45 0 .25 1"
              >
                <mpath href={'#' + uid + w.id} />
              </animateMotion>
            </circle>
          ))}
        </g>
      </svg>
      <div className="td-dcol td-dcol-l">
        {LEFT.map((c, i) => (
          <div
            key={c.title}
            className="td-node"
            ref={(n) => {
              lefts.current[i] = n
            }}
            onPointerEnter={() => setHot('L' + i)}
            style={{ '--d': 0.2 + i * 0.1 + 's' }}
          >
            <span className="td-node-ic td-node-ic-g">
              <Glyph kind={c.kind} />
            </span>
            <span className="td-node-tx">
              <span className="td-mono td-node-tag">{c.tag}</span>
              <span className="td-node-title">{c.title}</span>
            </span>
          </div>
        ))}
      </div>
      <div className="td-dhub">
        <div className="td-hub" ref={hub}>
          <span className="td-hub-ring" />
          <Mark size={30} />
        </div>
        <div className="td-hub-chips" aria-label="Auth, Realtime, RLS">
          {['Auth', 'Realtime', 'RLS'].map((c, i) => (
            <span key={c} className="td-chip td-mono" style={{ '--i': i }}>
              <i className="td-chip-dot" />
              {c}
            </span>
          ))}
        </div>
      </div>
      <div className="td-dcol td-dcol-r">
        {RIGHT.map((c, i) => (
          <div
            key={c.title}
            className="td-node"
            ref={(n) => {
              rights.current[i] = n
            }}
            onPointerEnter={() => setHot('R' + i)}
            style={{ '--d': 0.8 + i * 0.1 + 's' }}
          >
            <span className="td-node-ic">
              <Glyph kind={c.kind} />
            </span>
            <span className="td-node-tx">
              <span className="td-node-title">{c.title}</span>
              <span className="td-node-sub">{c.sub}</span>
            </span>
            <span className="td-node-ok">
              <Check />
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------ preloader */

const PRE_TILES = 20

function Preloader({ height, out, markRef, countRef, barRef, flight }) {
  return (
    <div
      className={'td-pre' + (out ? ' is-out' : '')}
      style={{ height }}
      role="status"
      aria-label="Loading SyncSpace"
    >
      <div className="td-pre-field" aria-hidden="true">
        <i className="td-pre-grid" />
        <i className="td-pre-glow" />
        <div className="td-pre-bar" ref={barRef}>
          {Array.from({ length: PRE_TILES }, (_, i) => (
            <i key={i} />
          ))}
        </div>
        <p className="td-pre-cap td-mono">
          <span>Synchronising workspace</span>
        </p>
        <p className="td-pre-num">
          <span ref={countRef}>000</span>
        </p>
      </div>
      <div
        className="td-pre-mark"
        ref={markRef}
        style={flight}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" width="96" height="96">
          <rect
            className="td-pt td-pt-0"
            x="2"
            y="2"
            width="9"
            height="9"
            rx="1.6"
            fill="currentColor"
          />
          <rect
            className="td-pt td-pt-1"
            x="2"
            y="13"
            width="9"
            height="9"
            rx="1.6"
            fill="currentColor"
            opacity=".42"
          />
          <rect
            className="td-pt td-pt-2"
            x="13"
            y="13"
            width="9"
            height="9"
            rx="1.6"
            fill="currentColor"
          />
          <path
            className="td-pt td-pt-3"
            d="M17.5 2.6l4.9 4.9-4.9 4.9-4.9-4.9z"
            fill="currentColor"
            opacity=".75"
          />
        </svg>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- steps */

function StepIcon({ i }) {
  const s = { pathLength: 1, className: 'td-dr' }
  if (i === 0) {
    return (
      <svg viewBox="0 0 160 120" aria-hidden="true">
        <g className="td-spinslow">
          <circle cx="80" cy="60" r="44" {...s} />
          <circle cx="124" cy="60" r="3" className="td-ic-red" />
        </g>
        <path d="M66 44h28M66 54h28M66 64h28M66 74h18" {...s} />
        <circle
          cx="80"
          cy="60"
          r="27"
          strokeDasharray="2 5"
          className="td-ic-soft"
        />
      </svg>
    )
  }
  if (i === 1) {
    return (
      <svg viewBox="0 0 160 120" aria-hidden="true">
        <path d="M14 72L46 72L66 48L86 76L106 52L146 52" {...s} />
        <circle cx="66" cy="48" r="3.5" className="td-ic-red" />
        <circle cx="86" cy="76" r="3.5" />
        <circle cx="106" cy="52" r="3.5" className="td-ic-red" />
        <path d="M14 92H146" className="td-ic-soft" strokeDasharray="2 5" />
      </svg>
    )
  }
  if (i === 2) {
    return (
      <svg viewBox="0 0 160 120" aria-hidden="true">
        {[0, 1, 2].map((k) => (
          <path
            key={k}
            pathLength={1}
            className={'td-dr td-layer td-layer-' + k}
            d={
              'M80 ' +
              (26 + k * 20) +
              'L130 ' +
              (50 + k * 20) +
              'L80 ' +
              (74 + k * 20) +
              'L30 ' +
              (50 + k * 20) +
              'Z'
            }
          />
        ))}
        <circle cx="130" cy="50" r="3" className="td-ic-red" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 160 120" aria-hidden="true">
      <path d="M20 100H52V80H78V60H104V40H130V20" {...s} />
      <path d="M20 108H140" className="td-ic-soft" strokeDasharray="2 5" />
      {[
        [52, 80],
        [78, 60],
        [104, 40],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="3" />
      ))}
      <circle cx="130" cy="20" r="3.5" className="td-ic-red" />
    </svg>
  )
}

/* ------------------------------------------------------------- template */

export default function LandingPage({
  height = '100svh',
  preloader = true,
  className,
  style,
}) {
  const root = React.useRef(null)
  const stmt = React.useRef(null)
  const words = React.useRef([])
  const cta = React.useRef(null)
  const menuBtn = React.useRef(null)
  const menuPanel = React.useRef(null)
  const [menu, setMenu] = React.useState(false)
  const [open, setOpen] = React.useState(0)
  const [statsIn, setStatsIn] = React.useState(false)
  const [lineY, setLineY] = React.useState(-1)
  const [pre, setPre] = React.useState(() =>
    preloader && !reduced() ? 'load' : 'off',
  )
  const [flight, setFlight] = React.useState({})
  const preMark = React.useRef(null)
  const preCountEl = React.useRef(null)
  const preBar = React.useRef(null)
  const navMark = React.useRef(null)
  const navLinks = React.useRef([])
  const [sec, setSec] = React.useState(-1)
  const [ind, setInd] = React.useState({ x: 0, w: 0 })
  const [stuck, setStuck] = React.useState(false)
  const [videoError, setVideoError] = React.useState(false)
  const [demoError, setDemoError] = React.useState(false)
  const demoVideoRef = React.useRef(null)

  React.useEffect(() => {
    if (demoVideoRef.current) {
      demoVideoRef.current.playbackRate = 1.5
    }
  }, [])

  const statement = STATEMENT.split(' ')

  // Reveal on arrival: every [data-r] gets .is-in once, and the stats start counting.
  React.useEffect(() => {
    const el = root.current
    if (!el) return
    const items = Array.from(el.querySelectorAll('[data-r]'))
    if (reduced() || typeof IntersectionObserver === 'undefined') {
      items.forEach((n) => n.classList.add('is-in'))
      const rafId = requestAnimationFrame(() => setStatsIn(true))
      return () => cancelAnimationFrame(rafId)
    }
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          if (!e.isIntersecting) continue
          e.target.classList.add('is-in')
          if (e.target.dataset.r === 'stats') setStatsIn(true)
          io.unobserve(e.target)
        }
      },
      { rootMargin: '0px 0px -10% 0px', threshold: 0.12 },
    )
    items.forEach((n) => io.observe(n))
    return () => io.disconnect()
  }, [])

  // One damped loop for the scroll-read statement, the hero parallax and the closing glow.
  React.useEffect(() => {
    const el = root.current
    if (!el) return
    const still = reduced()
    let raf = 0
    let last = 0
    const cur = {
      read: still ? 1 : 0,
      steps: still ? 1 : 0,
      px: 0,
      py: 0,
      gx: 0.24,
      gy: 0.3,
    }
    const tgt = {
      read: still ? 1 : 0,
      steps: still ? 1 : 0,
      px: 0,
      py: 0,
      gx: 0.24,
      gy: 0.3,
    }
    const cols = Array.from(el.querySelectorAll('.td-col'))
    const colBox = el.querySelector('.td-cols')
    const paint = () => {
      const n = words.current.length
      words.current.forEach((w, i) => {
        if (w) w.style.opacity = String(0.16 + 0.84 * wordInk(cur.read, i, n))
      })
      cols.forEach((c, i) => {
        const f = stepFill(cur.steps, i, cols.length)
        c.style.setProperty('--k', f.toFixed(4))
        c.classList.toggle('is-lit', f > 0.98)
      })
      el.style.setProperty('--td-px', cur.px.toFixed(4))
      el.style.setProperty('--td-py', cur.py.toFixed(4))
      cta.current?.style.setProperty(
        '--td-gx',
        (cur.gx * 100).toFixed(2) + '%',
      )
      cta.current?.style.setProperty(
        '--td-gy',
        (cur.gy * 100).toFixed(2) + '%',
      )
    }
    const frame = (t) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016
      last = t
      let busy = false
      for (const k of Object.keys(cur)) {
        cur[k] = damp(
          cur[k],
          tgt[k],
          dt,
          k === 'read' ? 0.28 : k === 'steps' ? 0.4 : 0.55,
        )
        if (Math.abs(cur[k] - tgt[k]) > 0.0005) busy = true
        else cur[k] = tgt[k]
      }
      paint()
      raf = busy ? requestAnimationFrame(frame) : 0
      if (!busy) last = 0
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame)
    }
    const onScroll = () => {
      const p = stmt.current
      if (p && !still) {
        const r = p.getBoundingClientRect()
        tgt.read = readProgress(r.top, r.bottom, window.innerHeight)
      }
      if (colBox && !still) {
        const r = colBox.getBoundingClientRect()
        tgt.steps = readProgress(r.top, r.bottom, window.innerHeight)
      }
      kick()
    }
    const onMove = (e) => {
      if (still || e.pointerType !== 'mouse') return
      tgt.px = (e.clientX / window.innerWidth) * 2 - 1
      tgt.py = (e.clientY / window.innerHeight) * 2 - 1
      const c = cta.current?.getBoundingClientRect()
      if (c && e.clientY > c.top && e.clientY < c.bottom) {
        tgt.gx = clamp01((e.clientX - c.left) / c.width)
        tgt.gy = clamp01((e.clientY - c.top) / c.height)
      }
      kick()
    }
    onScroll()
    paint()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      window.removeEventListener('pointermove', onMove)
    }
  }, [])

  // Preloader: progress eases towards preTarget; at 100 the mark flies into the nav logo and the field opens into the frame.
  useIso(() => {
    if (pre !== 'load') return
    let raf = 0
    let last = 0
    let shown = 0
    let lit = 0
    const t0 = performance.now()
    const fontsReady = () => !document.fonts || document.fonts.status === 'loaded'
    const tiles = preBar.current ? Array.from(preBar.current.children) : []
    const tick = (t) => {
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016
      last = t
      const ready = document.readyState === 'complete' && fontsReady()
      const target = preTarget((t - t0) / 1000, ready)
      shown = damp(shown, target, dt, 0.12)
      if (target >= 1 && shown >= 0.995) shown = 1
      if (preCountEl.current) preCountEl.current.textContent = preCount(shown)
      const on = Math.floor(shown * tiles.length + 0.0001)
      for (; lit < on; lit++) tiles[lit].classList.add('is-on')
      if (shown >= 1) {
        const a = preMark.current?.getBoundingClientRect()
        const b = navMark.current?.getBoundingClientRect()
        if (a && b && a.width > 0) {
          setFlight({
            '--fx':
              (b.left + b.width / 2 - (a.left + a.width / 2)).toFixed(1) + 'px',
            '--fy':
              (b.top + b.height / 2 - (a.top + a.height / 2)).toFixed(1) + 'px',
            '--fs': (b.width / a.width).toFixed(4),
          })
        }
        setPre('out')
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [pre])

  React.useEffect(() => {
    if (pre !== 'out') return
    const id = window.setTimeout(() => setPre('off'), 1500)
    return () => window.clearTimeout(id)
  }, [pre])

  // Current section: one marker slides between the nav links as the reader moves down the page.
  React.useEffect(() => {
    const el = root.current
    if (!el) return
    let raf = 0
    const read = () => {
      raf = 0
      const tops = NAV.map(([, h]) => {
        const s = el.querySelector(h)
        return s ? s.getBoundingClientRect().top : Infinity
      })
      setSec(activeSection(tops, window.innerHeight))
      const nav = el.querySelector('.td-nav')
      setStuck(!!nav && nav.getBoundingClientRect().top <= 0.5 && window.scrollY > 0)
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read)
    }
    read()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  useIso(() => {
    const place = () => {
      const a = sec >= 0 ? navLinks.current[sec] : null
      if (a && a.offsetWidth > 0) {
        setInd({
          x: a.offsetLeft,
          w: a.offsetWidth - (parseFloat(getComputedStyle(a).letterSpacing) || 0),
        })
      } else {
        setInd((p) => ({ x: p.x, w: 0 }))
      }
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [sec])

  // Phone menu: Escape closes it and focus goes back to the button.
  React.useEffect(() => {
    if (!menu) return
    menuPanel.current?.querySelector('a')?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setMenu(false)
        menuBtn.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menu])

  const bars = hatch(110)
  const gid = 'tdg' + React.useId().replace(/[^a-zA-Z0-9]/g, '')

  return (
    <div
      ref={root}
      className={
        'td-root' +
        (pre === 'load' ? ' is-loading' : '') +
        (pre !== 'off' ? ' is-pre' : '') +
        (className ? ' ' + className : '')
      }
      style={style}
      aria-busy={pre === 'load' ? true : undefined}
    >
      <style>{CSS}</style>
      {pre !== 'off' ? (
        <Preloader
          height={height}
          out={pre === 'out'}
          markRef={preMark}
          countRef={preCountEl}
          barRef={preBar}
          flight={flight}
        />
      ) : null}
      <div className="td-page">
        <Link className="td-strip" to="/signup">
          <span>
            SyncSpace Workspace · Real-time channels, Kanban boards &amp; cloud
            vault — Create your workspace
          </span>
          <Arrow />
        </Link>

        <header className={'td-nav' + (stuck ? ' is-stuck' : '')}>
          <div className="td-wrap td-nav-in">
            <a className="td-logo" href="#td-top" aria-label="SyncSpace home">
              <span className="td-nav-mark" ref={navMark}>
                <Mark />
              </span>
              SyncSpace
            </a>
            <nav className="td-links" aria-label="Sections">
              {NAV.map(([l, h], i) => (
                <a
                  key={l}
                  ref={(n) => {
                    navLinks.current[i] = n
                  }}
                  className={'td-link td-mono' + (sec === i ? ' is-here' : '')}
                  href={h}
                  aria-current={sec === i ? 'location' : undefined}
                >
                  {l}
                </a>
              ))}
              <i
                className="td-ind"
                aria-hidden="true"
                style={{
                  width: ind.w,
                  transform: 'translateX(' + ind.x + 'px)',
                  opacity: ind.w ? 1 : 0,
                }}
              />
            </nav>
            <div className="td-nav-cta">
              <Link className="td-link td-mono" to="/login">
                Log In
              </Link>
              <Btn to="/signup">Get Started</Btn>
            </div>
            <button
              ref={menuBtn}
              className="td-burger"
              type="button"
              aria-expanded={menu}
              aria-controls="td-menu"
              aria-label={menu ? 'Close menu' : 'Open menu'}
              onClick={() => setMenu((m) => !m)}
            >
              <i />
              <i />
            </button>
          </div>
          <div
            id="td-menu"
            ref={menuPanel}
            className={'td-menu' + (menu ? ' is-open' : '')}
            hidden={!menu}
          >
            {NAV.map(([l, h], i) => (
              <a
                key={l}
                className={'td-menu-link' + (sec === i ? ' is-here' : '')}
                href={h}
                aria-current={sec === i ? 'location' : undefined}
                onClick={() => setMenu(false)}
              >
                {l}
              </a>
            ))}
            <Link
              className="td-menu-link"
              to="/login"
              onClick={() => setMenu(false)}
            >
              Log In
            </Link>
            <Btn to="/signup" onClick={() => setMenu(false)}>
              Get Started
            </Btn>
          </div>
        </header>

        <section id="td-top" className="td-hero" style={{ minHeight: height }}>
          <Room />
          <i className="td-ping" aria-hidden="true" />
          <div className="td-par td-par-l" aria-hidden="true">
            <Ghost variant={4} />
            <Ghost variant={0} />
            <Ghost variant={1} />
          </div>
          <div className="td-par td-par-r" aria-hidden="true">
            <Ghost variant={5} />
            <Ghost variant={2} />
            <Ghost variant={3} />
          </div>
          <div className="td-hero-copy">
            <h1 className="td-h1">
              <span className="td-line">
                <span style={{ '--d': '0.15s' }}>Team work,</span>{' '}
                <span className="td-red" style={{ '--d': '0.27s' }}>
                  synchronised
                </span>
              </span>
              <span className="td-line">
                <span style={{ '--d': '0.39s' }}>across every channel.</span>
              </span>
            </h1>
            <p className="td-sub">
              Distributed teams need one calm workspace for communication, file
              sharing, and collaborative work. SyncSpace brings real-time
              channels, Kanban task boards, and a cloud file vault under strict
              PostgreSQL RLS governance.
            </p>
            <div className="td-hero-cta">
              <Btn to="/signup">Get Started</Btn>
              <Btn to="/login" dark>
                Log In
              </Btn>
            </div>
          </div>
          <div className="td-queue-wrap">
            <Queue />
          </div>
        </section>

        <section
          id="td-clients"
          className="td-clients"
          aria-label="Core workspace capabilities"
        >
          <div className="td-rule">
            <span className="td-mono">Built for distributed teams</span>
          </div>
          <div className="td-marquee">
            {[0, 1].map((k) => (
              <ul
                key={k}
                className="td-track"
                aria-hidden={k === 1 ? true : undefined}
              >
                {PILLARS.map((c, i) => (
                  <li key={c} className="td-client">
                    <span className={'td-client-mark td-cm-' + (i % 4)} />
                    {c}
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </section>

        <section id="td-statement" className="td-statement">
          <div className="td-wrap">
            <p ref={stmt} className="td-say" aria-label={statement.join(' ')}>
              {statement.map((w, i) => (
                <span
                  key={i}
                  aria-hidden="true"
                  ref={(n) => {
                    words.current[i] = n
                  }}
                  className="td-word"
                >
                  {w + ' '}
                </span>
              ))}
            </p>
          </div>
        </section>

        <section id="td-flow" className="td-flow">
          {lineY >= 0 ? (
            <i className="td-hline" style={{ top: lineY }} aria-hidden="true" />
          ) : null}
          <div className="td-wrap">
            <p className="td-eyebrow td-mono" data-r="">
              Core platform modules
            </p>
            <h2 className="td-h2" data-r="" style={{ '--d': '0.08s' }}>
              From channel messages to governed tasks and files.
            </h2>
            <div className="td-panel">
              <div className="td-panel-head td-mono">
                <span>01 / Team inputs</span>
                <span>02 / SyncSpace hub</span>
                <span>03 / Governed modules</span>
              </div>
              <Diagram onLine={setLineY} />
            </div>
          </div>
        </section>

        <section id="td-preview" className="td-preview">
          <div className="td-wrap">
            <p className="td-eyebrow td-mono" data-r="">
              LIVE WORKSPACE PREVIEW
            </p>
            <h2
              className="td-h2 td-h2-preview"
              data-r=""
              style={{ '--d': '0.08s' }}
            >
              Chat, Kanban, and File Vault in one flow.
            </h2>
            <div className="max-w-5xl mx-auto">
              <div
                className="td-browser"
                data-r=""
                style={{ '--d': '0.14s' }}
              >
                <div className="td-browser-bar">
                  <div className="td-browser-dots" aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </div>
                  <span className="td-browser-url td-mono">
                    syncspace.app/workspace/engineering
                  </span>
                  <span className="td-browser-status td-mono">
                    <i className="td-dot-live" />
                    Live Demo
                  </span>
                </div>
                <div className="td-browser-body">
                  {demoError ? (
                    <div className="td-demo-fallback">
                      <span className="td-demo-fallback-pill td-mono">
                        <i className="td-dot-live" />
                        Realtime Workspace Active
                      </span>
                      <p className="td-demo-fallback-title">
                        Team channels, Kanban workflow, and private Cloud File
                        Vault running in sync.
                      </p>
                      <p className="td-demo-fallback-sub">
                        PostgreSQL RLS · Supabase Realtime · Signed Storage URLs
                      </p>
                    </div>
                  ) : videoError ? (
                    <img
                      src="/demo.gif"
                      alt="SyncSpace live collaboration demo"
                      className="w-full h-auto block"
                      onError={() => setDemoError(true)}
                    />
                  ) : (
                    <video
                      ref={demoVideoRef}
                      src="/demo.mp4"
                      poster="/demo.gif"
                      autoPlay
                      loop
                      muted
                      playsInline
                      onLoadedMetadata={(e) => {
                        e.currentTarget.playbackRate = 1.5
                      }}
                      onError={() => setVideoError(true)}
                      className="w-full h-auto block bg-white"
                      aria-label="SyncSpace live collaboration demo"
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="td-steps" className="td-steps">
          <div className="td-wrap">
            <p className="td-eyebrow td-mono" data-r="">
              Role-Based Access Governance (RBAC + PostgreSQL RLS)
            </p>
            <h2 className="td-h2" data-r="" style={{ '--d': '0.08s' }}>
              Four strict authorisation tiers protecting every row.
            </h2>
            <ol className="td-cols">
              {ROLES.map((s, i) => (
                <li
                  key={s.label}
                  className="td-col"
                  data-r=""
                  style={{ '--d': 0.1 + i * 0.12 + 's' }}
                >
                  <span className="td-mono td-col-label">{s.label}</span>
                  <span className="td-col-art">
                    <StepIcon i={i} />
                  </span>
                  <span className="td-col-title">{s.title}</span>
                  <span className="td-col-body">{s.body}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="td-numbers" className="td-numbers">
          <div className="td-wrap">
            <div className="td-statcard" data-r="stats">
              <svg
                className="td-curve"
                viewBox="0 0 1100 400"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="currentColor" stopOpacity=".55" />
                    <stop offset="1" stopColor="currentColor" stopOpacity=".04" />
                  </linearGradient>
                </defs>
                <g className="td-hatch" fill={'url(#' + gid + ')'}>
                  {bars.map((b, i) => (
                    <rect
                      key={i}
                      x={i * 10 + 2}
                      y={400 - b * 400}
                      width="1.4"
                      height={b * 400}
                    />
                  ))}
                </g>
                <path
                  className="td-curve-line"
                  pathLength={1}
                  d={
                    'M0 ' +
                    (400 - bars[0] * 400) +
                    bars
                      .map(
                        (b, i) =>
                          'L' +
                          (i * 10 + 2.7) +
                          ' ' +
                          (400 - b * 400).toFixed(1),
                      )
                      .join('')
                  }
                />
              </svg>
              <div className="td-stat-copy">
                <p className="td-eyebrow td-mono">Architecture &amp; schema</p>
                <h2 className="td-h3">
                  <span>Structured by design.</span>{' '}
                  <span className="td-soft">
                    Relational PostgreSQL tables, real-time subscriptions, and
                    cloud file storage working as one unit.
                  </span>
                </h2>
                <dl className="td-stats">
                  {STATS.map((s) => (
                    <div key={s.label} className="td-stat">
                      <dt className="td-stat-n">
                        <CountUp to={s.to} suffix={s.suffix} run={statsIn} />
                      </dt>
                      <dd className="td-stat-l">{s.label}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>
        </section>

        <section id="td-faq" className="td-faq">
          <div className="td-wrap td-faq-grid">
            <div data-r="">
              <p className="td-eyebrow td-mono">Questions</p>
              <h2 className="td-h2 td-h2-faq">
                How SyncSpace governs team behaviour.
              </h2>
            </div>
            <div className="td-acc" data-r="" style={{ '--d': '0.1s' }}>
              {FAQ.map((f, i) => {
                const on = open === i
                return (
                  <div key={f.q} className={'td-q' + (on ? ' is-open' : '')}>
                    <h3 className="td-q-h">
                      <button
                        type="button"
                        className="td-q-btn"
                        aria-expanded={on}
                        aria-controls={'td-a' + i}
                        id={'td-qb' + i}
                        onClick={() => setOpen(on ? -1 : i)}
                      >
                        <span>{f.q}</span>
                        <svg
                          className="td-chev"
                          width="12"
                          height="12"
                          viewBox="0 0 12 12"
                          aria-hidden="true"
                        >
                          <path
                            d="M2.5 4.5L6 8l3.5-3.5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </button>
                    </h3>
                    <div
                      className="td-a"
                      id={'td-a' + i}
                      role="region"
                      aria-labelledby={'td-qb' + i}
                    >
                      <div className="td-a-in">
                        <p>{f.a}</p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        <section id="td-cta" className="td-cta-sec">
          <div className="td-wrap">
            <div className="td-cta" ref={cta} data-r="">
              <i className="td-cta-dots" aria-hidden="true" />
              <div className="td-cta-in">
                <p className="td-eyebrow td-mono">Get started</p>
                <h2 className="td-h2 td-h2-cta">
                  Organise <span className="td-red">your</span> team
                  <br />
                  in one calm workspace.
                </h2>
                <p className="td-cta-sub">
                  Create your SyncSpace account to launch real-time channels,
                  collaborative Kanban boards, and your Cloud File Vault.
                </p>
                <div className="td-cta-actions">
                  <Btn to="/signup" dark>
                    Get Started
                  </Btn>
                  <Btn to="/login">Sign In</Btn>
                </div>
              </div>
            </div>
          </div>
        </section>

        <footer className="td-foot">
          <div className="td-wrap">
            <div className="td-foot-grid">
              <a className="td-logo" href="#td-top">
                <Mark />
                SyncSpace
              </a>
              {FOOT.map(([h, ls]) => (
                <div key={h} className="td-foot-col">
                  <p className="td-foot-h">{h}</p>
                  {ls.map(([l, href]) =>
                    href.startsWith('/') ? (
                      <Link key={l} className="td-foot-a" to={href}>
                        {l}
                      </Link>
                    ) : (
                      <a key={l} className="td-foot-a" href={href}>
                        {l}
                      </a>
                    ),
                  )}
                </div>
              ))}
              <div className="td-foot-col">
                <p className="td-foot-h">Security &amp; Trust</p>
                <a className="td-foot-a" href="#td-numbers">
                  PostgreSQL RLS
                </a>
                <a className="td-foot-a" href="#td-steps">
                  Role Governance
                </a>
                <a className="td-foot-a" href="#td-flow">
                  Cloud File Vault
                </a>
                <a className="td-foot-a" href="#td-top">
                  System Status
                </a>
              </div>
            </div>
            <div className="td-foot-base td-mono">
              <span>© 2026 SyncSpace. All rights reserved.</span>
              <span>Built for distributed teams.</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  )
}

const CSS =
  '.td-root{--td-frame:#e5452b;--td-page:#f5f1e8;--td-card:#fffdf8;--td-ink:#17140f;--td-mute:#6d665a;--td-soft:#a39b8c;--td-line:rgba(23,20,15,.11);--td-line2:rgba(23,20,15,.2);--td-red:#e5452b;--td-red-ink:#c9341c;--td-mint:#c4ecd6;--td-mint-ink:#1e5c3e;--td-green:#2a9a63;--td-box:#17140f;--td-box-ink:#fff;--td-peach:#ffd2b5;--td-px:0;--td-py:0;' +
  '--td-g:clamp(20px,5vw,64px);--td-pad:clamp(8px,2.4vw,34px);--td-ease:cubic-bezier(.22,.8,.24,1);position:relative;box-sizing:border-box;width:100%;padding:var(--td-pad);background:var(--td-frame);color:var(--td-ink);font-family:' +
  SANS +
  ';-webkit-font-smoothing:antialiased;overflow-x:clip}' +
  ':where(.dark) .td-root{--td-page:#15120e;--td-card:#1f1a15;--td-ink:#f3ede1;--td-mute:#b0a797;--td-soft:#7a7265;--td-line:rgba(243,237,225,.1);--td-line2:rgba(243,237,225,.2);--td-red-ink:#ff6a4d;--td-mint:#1c3a2b;--td-mint-ink:#b8ecd0;--td-green:#4cc38a;--td-box:#f3ede1;--td-box-ink:#17140f;--td-peach:#5a2a1a}' +
  '.td-root *{box-sizing:border-box}' +
  '.td-root :where(a,button){color:inherit;text-decoration:none;font:inherit;background:none;border:0;padding:0;cursor:pointer}' +
  '.td-root :where(h1,h2,h3,p,ul,ol,li,dl,dt,dd){margin:0;padding:0;list-style:none;font:inherit}' +
  '.td-root :where(a,button):focus-visible{outline:2px solid var(--td-red);outline-offset:3px;border-radius:2px}' +
  '.td-page{position:relative;background:var(--td-page);overflow:clip}' +
  '.td-root.is-loading .td-page *{animation-play-state:paused!important}' +
  '.td-nav-mark{display:inline-flex}' +
  '.td-root.is-pre .td-nav-mark{opacity:0}' +
  '.td-pre{position:absolute;left:0;top:0;width:100%;z-index:40;color:#fff6ec}' +
  '.td-pre.is-out{pointer-events:none}' +
  '.td-pre-field{position:absolute;inset:0;overflow:hidden;background:var(--td-frame);' +
  'clip-path:polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,50% 50%,50% 50%,50% 50%,50% 50%,50% 50%);' +
  'transition:clip-path 1.1s cubic-bezier(.7,0,.18,1) .3s}' +
  '.td-pre.is-out .td-pre-field{clip-path:polygon(evenodd,0 0,100% 0,100% 100%,0 100%,0 0,var(--td-pad) var(--td-pad),calc(100% - var(--td-pad)) var(--td-pad),calc(100% - var(--td-pad)) 101%,var(--td-pad) 101%,var(--td-pad) var(--td-pad))}' +
  '.td-pre-grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,246,236,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(255,246,236,.08) 1px,transparent 1px);background-size:56px 56px;background-position:center;-webkit-mask-image:radial-gradient(70% 70% at 50% 50%,#000,transparent);mask-image:radial-gradient(70% 70% at 50% 50%,#000,transparent);animation:td-gridpan 6s linear infinite}' +
  '.td-pre-glow{position:absolute;left:50%;top:50%;width:min(70vw,620px);aspect-ratio:1;border-radius:50%;background:radial-gradient(closest-side,rgba(255,214,190,.34),transparent);transform:translate(-50%,-50%);animation:td-breathe 2.4s ease-in-out infinite alternate}' +
  '.td-pre-mark{position:absolute;left:calc(50% - 48px);top:calc(50% - 67px);width:96px;height:96px;transform:translate(0,0) scale(1);transform-origin:50% 50%;transition:transform 1s cubic-bezier(.7,0,.2,1) .15s,color .3s ease 1.1s}' +
  '.td-pre-mark svg{display:block;overflow:visible}' +
  '.td-pt{transform-box:fill-box;transform-origin:50% 50%;animation:td-tile .95s cubic-bezier(.2,.9,.25,1.12) both}' +
  '.td-pt-0{--tx:-60px;--ty:-40px;--r:-35deg;animation-delay:.1s}.td-pt-1{--tx:-50px;--ty:56px;--r:28deg;animation-delay:.24s}' +
  '.td-pt-2{--tx:56px;--ty:48px;--r:-24deg;animation-delay:.38s}.td-pt-3{--tx:60px;--ty:-56px;--r:180deg;animation-delay:.52s}' +
  '.td-pre.is-out .td-pre-mark{transform:translate(var(--fx,0px),var(--fy,0px)) scale(var(--fs,1));color:var(--td-red)}' +
  '.td-pre-bar{position:absolute;left:calc(50% - 127.5px);top:calc(50% + 59px);display:grid;grid-template-columns:repeat(20,8px);gap:5px}' +
  '.td-pre-bar i{width:8px;height:8px;border:1px solid rgba(255,246,236,.45);border-radius:1.5px;transition:background .3s,border-color .3s,transform .45s cubic-bezier(.3,1.6,.5,1)}' +
  '.td-pre-bar i.is-on{background:#fff6ec;border-color:#fff6ec;transform:rotate(90deg)}' +
  '.td-pre-cap{position:absolute;right:calc(var(--td-pad) + var(--td-g));top:calc(var(--td-pad) + 22px);font-size:10px;letter-spacing:.2em;color:rgba(255,246,236,.82)}' +
  '.td-pre-cap span{display:inline-block;animation:td-rise .8s var(--td-ease) .2s both}' +
  '.td-pre-num{position:absolute;left:calc(var(--td-pad) + var(--td-g));bottom:calc(var(--td-pad) + 14px);font-family:' +
  MONO +
  ';font-size:clamp(48px,8vw,112px);line-height:1;letter-spacing:-.04em;font-variant-numeric:tabular-nums;color:#fff6ec}' +
  '.td-pre-num span{display:inline-block;animation:td-rise .8s var(--td-ease) .3s both}' +
  '.td-pre-bar,.td-pre-cap,.td-pre-num,.td-pre-grid,.td-pre-glow{transition:opacity .45s ease,transform .5s var(--td-ease)}' +
  '.td-pre.is-out .td-pre-bar{opacity:0;transform:translateY(14px)}' +
  '.td-pre.is-out .td-pre-cap{opacity:0;transform:translateY(-10px);transition-delay:.05s}' +
  '.td-pre.is-out .td-pre-num{opacity:0;transform:translateY(16px);transition-delay:.1s}' +
  '.td-pre.is-out .td-pre-grid,.td-pre.is-out .td-pre-glow{opacity:0;transition-duration:.7s}' +
  '.td-wrap{width:min(1120px,100% - 2 * var(--td-g));margin:0 auto}' +
  '.td-mono{font-family:' +
  MONO +
  ';font-size:11px;letter-spacing:.14em;text-transform:uppercase}' +
  '.td-red{color:var(--td-red-ink)}' +
  '.td-strip{display:flex;align-items:center;justify-content:center;gap:8px;min-height:30px;padding:6px 16px;background:var(--td-mint);color:var(--td-mint-ink);font-size:12px;font-weight:500;text-align:center;animation:td-drop .7s var(--td-ease) both}' +
  '.td-strip svg{transition:transform .35s var(--td-ease)}' +
  '.td-nav{position:sticky;top:0;z-index:20;background:var(--td-page);transition:box-shadow .45s var(--td-ease);animation:td-fade .8s var(--td-ease) .1s both}' +
  '.td-nav.is-stuck{box-shadow:0 1px 0 var(--td-line2),0 18px 30px -26px rgba(60,30,10,.4)}' +
  '.td-clients,.td-statement,.td-flow,.td-preview,.td-steps,.td-numbers,.td-faq,.td-cta-sec{scroll-margin-top:72px}' +
  '.td-nav-in{display:flex;align-items:center;gap:24px;height:72px}' +
  '.td-logo{display:inline-flex;align-items:center;gap:9px;font-weight:600;font-size:17px;letter-spacing:-.01em}' +
  '.td-logo .td-mark{color:var(--td-red)}' +
  '.td-links{position:relative;display:flex;gap:30px;margin:0 auto}' +
  '.td-link{position:relative;color:var(--td-mute);padding:6px 0;transition:color .3s}' +
  '.td-link.is-here{color:var(--td-ink)}' +
  '.td-ind{position:absolute;left:0;bottom:-1px;height:2px;background:var(--td-red);pointer-events:none;transition:transform .6s var(--td-ease),width .6s var(--td-ease),opacity .35s}' +
  '.td-link::after{content:"";position:absolute;left:0;right:0;bottom:0;height:1px;background:var(--td-red);transform:scaleX(0);transform-origin:right;transition:transform .45s var(--td-ease)}' +
  '.td-nav-cta{display:flex;align-items:center;gap:20px}' +
  '.td-btn{display:inline-flex;align-items:stretch;height:38px;font-family:' +
  MONO +
  ';font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#fff;transition:transform .18s var(--td-ease)}' +
  '.td-btn:active{transform:scale(.97)}' +
  '.td-btn-l{display:flex;align-items:center;padding:0 18px;background:var(--td-red);transition:background .3s}' +
  '.td-btn-a{display:flex;align-items:center;justify-content:center;width:38px;background:var(--td-box);color:var(--td-box-ink);overflow:hidden}' +
  '.td-btn-a svg{transition:transform .45s var(--td-ease)}' +
  '.td-btn-dark .td-btn-l{background:var(--td-box);color:var(--td-box-ink)}' +
  '.td-btn-dark .td-btn-a{background:var(--td-red);color:#fff}' +
  '.td-burger{display:none;width:40px;height:40px;margin-left:auto;position:relative}' +
  '.td-burger i{position:absolute;left:10px;right:10px;height:1.5px;background:var(--td-ink);transition:transform .4s var(--td-ease)}' +
  '.td-burger i:first-child{top:15px}.td-burger i:last-child{top:23px}' +
  '.td-burger[aria-expanded=true] i:first-child{transform:translateY(4px) rotate(45deg)}' +
  '.td-burger[aria-expanded=true] i:last-child{transform:translateY(-4px) rotate(-45deg)}' +
  '.td-menu{position:absolute;left:0;right:0;top:100%;padding:12px var(--td-g) 22px;background:var(--td-page);border-bottom:1px solid var(--td-line2);display:flex;flex-direction:column;gap:4px}' +
  '.td-menu[hidden]{display:none}' +
  '.td-menu.is-open{animation:td-drop .45s var(--td-ease) both}' +
  '.td-menu-link{padding:12px 0;font-size:20px;border-bottom:1px solid var(--td-line)}' +
  '.td-menu-link.is-here{color:var(--td-red-ink)}' +
  '.td-menu .td-btn{margin-top:14px;align-self:flex-start}' +
  '.td-hero{position:relative;display:flex;flex-direction:column;align-items:center;padding:clamp(28px,6vh,64px) 0 0;overflow:hidden}' +
  '.td-room{position:absolute;left:0;bottom:0;width:100%;height:64%;pointer-events:none;-webkit-mask-image:linear-gradient(to bottom,transparent,#000 30%,#000 88%,transparent);mask-image:linear-gradient(to bottom,transparent,#000 30%,#000 88%,transparent)}' +
  '.td-room path,.td-room circle{fill:none;stroke:var(--td-line2);stroke-width:1;stroke-dasharray:1;stroke-dashoffset:1;animation:td-draw 1.8s var(--td-ease) var(--d,0s) forwards}' +
  '.td-room .td-arcs circle{stroke:var(--td-red);opacity:.16}' +
  '.td-ping{position:absolute;left:calc(50% - min(520px,40vw));top:clamp(20px,4vh,40px);width:7px;height:7px;border-radius:50%;background:var(--td-red);box-shadow:0 0 0 0 rgba(229,69,43,.45);animation:td-ping 2.6s ease-out 1.6s infinite}' +
  '.td-hero-copy{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;text-align:center;padding:0 var(--td-g)}' +
  '.td-h1{font-size:clamp(34px,5.6vw,84px);line-height:1.06;letter-spacing:-.04em;font-weight:500}' +
  '.td-line{display:block;white-space:nowrap}' +
  '.td-line>span{display:inline-block;animation:td-rise 1s var(--td-ease) var(--d,0s) both}' +
  '.td-sub{margin-top:22px;max-width:56ch;color:var(--td-mute);font-size:clamp(14px,1.15vw,16px);line-height:1.6;animation:td-rise 1s var(--td-ease) .55s both}' +
  '.td-hero-cta{margin-top:28px;display:flex;flex-wrap:wrap;justify-content:center;gap:12px;animation:td-rise 1s var(--td-ease) .7s both}' +
  '.td-cta-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:12px}' +
  '.td-par{position:absolute;inset:0;pointer-events:none;transform:translate(calc(var(--td-px) * 14px),calc(var(--td-py) * 8px))}' +
  '.td-par-r{transform:translate(calc(var(--td-px) * -14px),calc(var(--td-py) * 8px))}' +
  '.td-ghost{position:absolute;width:clamp(120px,13vw,190px);aspect-ratio:1.55;animation:td-fade 1.4s var(--td-ease) 1s both}' +
  '.td-ghost-in{position:absolute;inset:0;border:1px solid var(--td-line2);background:color-mix(in srgb,var(--td-card) 55%,transparent);padding:12%;display:flex;flex-direction:column;gap:9%;animation:td-float 7s ease-in-out infinite alternate}' +
  '.td-ghost-0{left:3%;top:57%}.td-ghost-1{left:11%;top:73%}.td-ghost-2{right:7%;top:56%}.td-ghost-3{right:2.5%;top:72%}' +
  '.td-ghost-1 .td-ghost-in{animation-delay:-2.5s}.td-ghost-2 .td-ghost-in{animation-delay:-4s}.td-ghost-3 .td-ghost-in{animation-delay:-1s}' +
  '.td-ghost-bar{display:block;height:6%;width:30%;background:var(--td-line2)}' +
  '.td-ghost-line{display:block;height:3%;background:var(--td-line)}' +
  '.td-ghost-4{left:22%;top:50%;width:clamp(80px,8vw,124px)}.td-ghost-5{right:22%;top:49%;width:clamp(80px,8vw,124px)}' +
  '.td-ghost-4 .td-ghost-in{animation-delay:-5.5s}.td-ghost-5 .td-ghost-in{animation-delay:-3s}' +
  '.td-ghost-stand{position:absolute;left:50%;top:100%;width:1px;height:24%;background:var(--td-line2)}' +
  '.td-ghost-stand::after{content:"";position:absolute;left:-18px;bottom:0;width:36px;height:1px;background:var(--td-line2)}' +
  '.td-ghost-sq{position:absolute;left:-7%;top:18%;width:14%;aspect-ratio:1;background:var(--td-red)}' +
  '.td-ghost-glow{position:absolute;right:16%;top:-5px;width:10px;height:10px;border-radius:50%;background:var(--td-red);box-shadow:0 0 18px 8px rgba(229,69,43,.35)}' +
  '.td-queue-wrap{position:relative;z-index:2;width:min(440px,100% - 2 * var(--td-g));margin:clamp(36px,6vh,60px) 0 0;animation:td-rise 1.1s var(--td-ease) .9s both}' +
  '.td-queue{background:var(--td-card);border:1px solid var(--td-line2);border-bottom:0;box-shadow:0 30px 60px -30px rgba(60,30,10,.28)}' +
  '.td-queue-head{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid var(--td-line);color:var(--td-mute);font-size:9.5px}' +
  '.td-queue-head span{display:inline-flex;align-items:center;gap:7px}' +
  '.td-dot-grey{width:8px;height:8px;border-radius:50%;border:1px solid var(--td-soft)}' +
  '.td-dot-live{width:6px;height:6px;border-radius:50%;background:var(--td-green);animation:td-blink 1.6s ease-in-out infinite}' +
  '.td-row{position:relative;display:flex;gap:12px;padding:13px 16px;border-bottom:1px solid var(--td-line);animation:td-rise .8s var(--td-ease) var(--d,0s) both;transition:background .4s}' +
  '.td-row::before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--td-red);transform:scaleY(0);transition:transform .5s var(--td-ease)}' +
  '.td-row-flag::before{transform:scaleY(1)}' +
  '.td-row-flag{background:color-mix(in srgb,var(--td-red) 5%,transparent)}' +
  '.td-row-ic{flex:none;display:flex;align-items:center;justify-content:center;width:26px;height:26px;margin-top:2px;border-radius:5px;background:var(--td-line);color:var(--td-mute);transition:background .45s,color .45s}' +
  '.td-row-done .td-row-ic{background:color-mix(in srgb,var(--td-green) 16%,transparent);color:var(--td-green)}' +
  '.td-row-flag .td-row-ic{background:var(--td-red);color:#fff}' +
  '.td-tick{stroke-dasharray:1;stroke-dashoffset:1;animation:td-draw .7s var(--td-ease) .15s forwards}' +
  '.td-row .td-tick{animation-delay:calc(var(--d,0s) + .35s)}' +
  '.td-flag{width:9px;height:9px;border:1.6px solid #fff;border-radius:1.5px}' +
  '.td-spin{width:12px;height:12px;border-radius:50%;border:1.6px solid var(--td-line2);border-top-color:var(--td-red);animation:td-spin .9s linear infinite}' +
  '.td-wait{width:10px;height:10px;border-radius:50%;border:1.4px dashed var(--td-soft)}' +
  '.td-row-tx{display:flex;flex-direction:column;gap:3px;min-width:0;flex:1}' +
  '.td-row-top{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:20px}' +
  '.td-row-tag{font-size:9px;color:var(--td-soft);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
  '.td-sign{flex:none;height:20px;padding:0 9px;border-radius:3px;background:var(--td-red);color:#fff;font-size:9px;letter-spacing:.12em;text-transform:uppercase;opacity:0;transform:translateX(6px);pointer-events:none;transition:opacity .35s var(--td-ease),transform .45s var(--td-ease),background .25s}' +
  '.td-row-flag .td-sign{opacity:1;transform:translateX(0);pointer-events:auto;transition-delay:.15s}' +
  '.td-row-flag .td-sign:active{transform:scale(.94);transition-delay:0s}' +
  '.td-sign:focus-visible{outline:2px solid var(--td-ink);outline-offset:2px}' +
  '.td-queue:focus{outline:none}' +
  '.td-queue.is-live .td-row .td-tick{animation-delay:.1s}' +
  '.td-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}' +
  '.td-row-title{font-size:13.5px;font-weight:500;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
  '.td-row-sub{font-size:12px;color:var(--td-mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;animation:td-fade .6s var(--td-ease) both}' +
  '.td-row-flag .td-row-sub{color:var(--td-red-ink)}' +
  '.td-clients{position:relative;padding:22px 0 30px}' +
  '.td-rule{display:flex;align-items:center;gap:16px;padding:0 var(--td-g);color:var(--td-mute);font-size:10px}' +
  '.td-rule::before,.td-rule::after{content:"";flex:1;height:1px;background:var(--td-line2)}' +
  '.td-rule .td-mono{font-size:10px}' +
  '.td-marquee{display:flex;overflow:hidden;margin-top:14px;padding:16px 0;background:color-mix(in srgb,var(--td-ink) 3.5%,transparent);-webkit-mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent);mask-image:linear-gradient(90deg,transparent,#000 12%,#000 88%,transparent)}' +
  '.td-track{display:flex;flex:none;gap:64px;padding-right:64px;animation:td-slide 38s linear infinite}' +
  '.td-client{display:inline-flex;align-items:center;gap:9px;white-space:nowrap;color:var(--td-mute);font-size:15px;font-weight:500;letter-spacing:-.01em;transition:color .3s}' +
  '.td-client-mark{width:14px;height:14px;border:1.5px solid currentColor}' +
  '.td-cm-1{border-radius:50%}.td-cm-2{transform:rotate(45deg) scale(.82)}.td-cm-3{border-radius:3px 50% 3px 50%}' +
  '.td-statement{position:relative;padding:clamp(90px,16vh,180px) 0}' +
  '.td-statement::after{content:"";position:absolute;right:0;top:8%;bottom:8%;width:calc((100% - min(1120px,100% - 2 * var(--td-g))) / 2);background-image:radial-gradient(circle,var(--td-line2) 1px,transparent 1.6px);background-size:14px 14px;-webkit-mask-image:linear-gradient(90deg,transparent,#000 70%);mask-image:linear-gradient(90deg,transparent,#000 70%);pointer-events:none}' +
  '.td-say{max-width:23em;font-size:clamp(26px,3.1vw,44px);line-height:1.18;letter-spacing:-.03em;font-weight:500}' +
  '.td-word{opacity:.16}' +
  '.td-flow,.td-preview,.td-steps,.td-numbers,.td-faq{padding:clamp(56px,10vh,110px) 0 0}' +
  '.td-eyebrow{color:var(--td-mute);font-size:10px}' +
  '.td-h2{margin-top:14px;max-width:16em;font-size:clamp(26px,2.9vw,40px);line-height:1.1;letter-spacing:-.03em;font-weight:500}' +
  '.td-h2-preview{max-width:none}' +
  '.td-browser{margin-top:32px;border:1px solid var(--td-line2);background:var(--td-card);box-shadow:0 30px 60px -30px rgba(60,30,10,.22)}' +
  '.td-browser-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:11px 16px;border-bottom:1px solid var(--td-line);background:color-mix(in srgb,var(--td-page) 65%,var(--td-card))}' +
  '.td-browser-dots{display:inline-flex;align-items:center;gap:6px}' +
  '.td-browser-dots i{width:8px;height:8px;border-radius:50%;border:1px solid var(--td-line2);background:var(--td-page)}' +
  '.td-browser-url{font-size:9.5px;color:var(--td-mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
  '.td-browser-status{display:inline-flex;align-items:center;gap:6px;font-size:9.5px;color:var(--td-green);white-space:nowrap}' +
  '.td-browser-body{background:var(--td-page)}' +
  '.td-demo-fallback{padding:clamp(44px,8vw,84px) 24px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:12px;background:var(--td-card)}' +
  '.td-demo-fallback-pill{display:inline-flex;align-items:center;gap:7px;padding:5px 10px;border:1px solid var(--td-line2);background:var(--td-page);font-size:9.5px;color:var(--td-ink)}' +
  '.td-demo-fallback-title{font-size:clamp(16px,1.8vw,22px);font-weight:500;letter-spacing:-.02em;color:var(--td-ink)}' +
  '.td-demo-fallback-sub{font-size:12.5px;color:var(--td-mute)}' +
  '.td-root [data-r]{opacity:0;transform:translateY(22px);transition:opacity .9s var(--td-ease) var(--d,0s),transform 1s var(--td-ease) var(--d,0s)}' +
  '.td-root [data-r].is-in{opacity:1;transform:translateY(0)}' +
  '.td-panel{position:relative;margin-top:36px;border:1px solid var(--td-line2);background:color-mix(in srgb,var(--td-card) 45%,transparent)}' +
  '.td-panel-head{display:grid;grid-template-columns:1fr 1fr 1fr;padding:14px 20px;border-bottom:1px solid var(--td-line);color:var(--td-soft);font-size:9.5px}' +
  '.td-panel-head span:nth-child(2){text-align:center}.td-panel-head span:nth-child(3){text-align:right}' +
  '.td-diagram{position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(120px,.7fr) minmax(0,1fr);align-items:center;gap:20px;padding:34px 28px}' +
  '.td-diagram[data-r]{transform:none}' +
  '.td-wires{position:absolute;left:0;top:0;pointer-events:none;overflow:visible}' +
  '.td-wire{fill:none;stroke:var(--td-red);stroke-opacity:.55;stroke-width:1.2;stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset 1.3s var(--td-ease) var(--d,0s),stroke-opacity .35s,stroke-width .35s}' +
  '.td-diagram.is-in .td-wire{stroke-dashoffset:0}' +
  '.td-wire.is-hot{stroke-opacity:1;stroke-width:2}' +
  '.td-pulses circle{fill:var(--td-red);opacity:0;transition:opacity .6s 2s}' +
  '.td-diagram.is-in .td-pulses circle{opacity:.9}' +
  '.td-dcol{position:relative;z-index:1;display:flex;flex-direction:column;gap:14px}' +
  '.td-dcol-l{gap:26px;max-width:260px}' +
  '.td-dcol-r{justify-self:end;width:100%;max-width:280px}' +
  '.td-node{display:flex;align-items:center;gap:11px;padding:11px 12px;background:var(--td-card);border:1px solid var(--td-line2);opacity:0;transform:translateY(14px);transition:opacity .7s var(--td-ease) var(--d,0s),transform .8s var(--td-ease) var(--d,0s),border-color .3s,box-shadow .3s}' +
  '.td-diagram.is-in .td-node{opacity:1;transform:translateY(0)}' +
  '.td-node-ic{flex:none;display:flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:6px;background:var(--td-line);color:var(--td-mute)}' +
  '.td-node-ic-g{background:color-mix(in srgb,var(--td-green) 14%,transparent);color:var(--td-green)}' +
  '.td-node-tx{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}' +
  '.td-node-tag{font-size:8.5px;color:var(--td-soft)}' +
  '.td-node-title{font-size:13px;font-weight:500;letter-spacing:-.01em}' +
  '.td-node-sub{font-size:11.5px;color:var(--td-mute)}' +
  '.td-node-ok{flex:none;display:flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:50%;background:color-mix(in srgb,var(--td-green) 16%,transparent);color:var(--td-green)}' +
  '.td-node-ok .td-tick{animation:none;transition:stroke-dashoffset .6s var(--td-ease) calc(var(--d,0s) + 1.1s)}' +
  '.td-diagram.is-in .td-node-ok .td-tick{stroke-dashoffset:0}' +
  '.td-dhub{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:16px}' +
  '.td-hub{position:relative;display:flex;align-items:center;justify-content:center;width:76px;height:76px;border-radius:14px;background:var(--td-red);color:#fff;box-shadow:0 0 0 10px color-mix(in srgb,var(--td-red) 10%,transparent),0 18px 40px -12px rgba(229,69,43,.6);transform:scale(.6);opacity:0;transition:transform 1s cubic-bezier(.3,1.5,.5,1) .4s,opacity .6s .4s}' +
  '.td-diagram.is-in .td-hub{transform:scale(1);opacity:1}' +
  '.td-hub-ring{position:absolute;inset:-10px;border-radius:20px;border:1px solid var(--td-red);opacity:0;animation:td-ring 2.8s ease-out 1.6s infinite}' +
  '.td-hub-chips{display:flex;gap:6px}' +
  '.td-chip-dot{display:inline-block;width:4px;height:4px;margin-right:5px;border-radius:50%;background:currentColor;vertical-align:1px}' +
  '.td-flow{position:relative}' +
  '.td-hline{position:absolute;left:0;right:0;height:1px;background:var(--td-red);opacity:.32;transform:scaleX(0);transition:transform 1.8s var(--td-ease) .1s;pointer-events:none}' +
  '.td-flow:has(.td-diagram.is-in) .td-hline{transform:scaleX(1)}' +
  '.td-port{fill:var(--td-page);stroke:var(--td-red);stroke-width:1.2;opacity:0;transition:opacity .45s var(--td-ease) var(--d,0s)}' +
  '.td-diagram.is-in .td-port{opacity:1}' +
  '.td-chip{padding:4px 7px;border:1px solid var(--td-line2);font-size:8.5px;color:var(--td-mute);background:var(--td-card);animation:td-chip 3.6s ease-in-out infinite;animation-delay:calc(var(--i) * 1.2s)}' +
  '.td-cols{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));margin-top:40px;border-left:1px solid var(--td-line2)}' +
  '.td-col{position:relative;display:flex;flex-direction:column;padding:18px 18px 26px;border-right:1px solid var(--td-line2);transition:background .4s}' +
  '.td-col::before{content:"";position:absolute;left:-1px;right:-1px;top:-1px;height:2px;background:var(--td-red);transform:scaleX(var(--k,0));transform-origin:left}' +
  '.td-col-label{display:flex;align-items:center;margin-left:-14px;color:var(--td-soft);font-size:9.5px;transition:color .5s var(--td-ease)}' +
  '.td-col-label::before{content:"";flex:none;width:6px;height:6px;margin-right:8px;background:var(--td-red);transform:scale(0);transition:transform .5s var(--td-ease)}' +
  '.td-col.is-lit .td-col-label{color:var(--td-red-ink)}' +
  '.td-col.is-lit .td-col-label::before{transform:scale(1)}' +
  '.td-col-art{display:block;margin:22px 0 26px;aspect-ratio:4/3;color:var(--td-ink)}' +
  '.td-col-art svg{display:block;width:100%;height:100%;overflow:visible}' +
  '.td-col-art path,.td-col-art circle{fill:none;stroke:currentColor;stroke-width:.8}' +
  '.td-col-art .td-dr{stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset 1.6s var(--td-ease) calc(var(--d,0s) + .3s)}' +
  '.td-col.is-in .td-col-art .td-dr{stroke-dashoffset:0}' +
  '.td-col-art circle:not(.td-dr):not(.td-ic-red):not(.td-ic-soft){fill:var(--td-page)}' +
  '.td-col-art .td-ic-red{fill:var(--td-red);stroke:none}' +
  '.td-col-art .td-ic-soft{stroke:var(--td-soft)}' +
  '.td-spinslow{transform-origin:80px 60px;animation:td-spin 26s linear infinite}' +
  '.td-layer{transition:transform .6s var(--td-ease),stroke-dashoffset 1.6s var(--td-ease) calc(var(--d,0s) + .3s)}' +
  '.td-col-title{font-size:15px;font-weight:500;line-height:1.3;letter-spacing:-.01em;max-width:16em}' +
  '.td-col-body{margin-top:10px;font-size:13px;line-height:1.55;color:var(--td-mute)}' +
  '.td-statcard{position:relative;overflow:hidden;border:1px solid var(--td-line);background:linear-gradient(160deg,var(--td-card),color-mix(in srgb,var(--td-peach) 28%,var(--td-page)));min-height:clamp(380px,46vw,520px)}' +
  '.td-curve{position:absolute;right:0;bottom:0;width:100%;height:84%;color:var(--td-red);clip-path:inset(0 100% 0 0);transition:clip-path 2.4s cubic-bezier(.6,0,.2,1) .2s}' +
  '.td-statcard.is-in .td-curve{clip-path:inset(0 0 0 0)}' +
  '.td-curve-line{fill:none;stroke:var(--td-red);stroke-width:1.6;vector-effect:non-scaling-stroke}' +
  '.td-stat-copy{position:relative;padding:clamp(24px,3.4vw,44px) clamp(24px,3.4vw,44px) clamp(90px,10vw,130px);max-width:520px}' +
  '.td-h3{margin-top:14px;font-size:clamp(22px,2.2vw,30px);line-height:1.15;letter-spacing:-.025em;font-weight:500}' +
  '.td-soft{color:var(--td-soft)}' +
  '.td-stats{display:grid;grid-template-columns:1fr 1fr;gap:28px 32px;margin-top:34px}' +
  '.td-stat{border-left:1px solid var(--td-line2);padding-left:14px}' +
  '.td-stat-n{font-size:clamp(30px,3vw,42px);letter-spacing:-.04em;font-weight:500;font-variant-numeric:tabular-nums}' +
  '.td-count{display:inline-grid}.td-count>span{grid-area:1/1}.td-count-size{visibility:hidden}' +
  '.td-stat-l{margin-top:6px;font-size:12px;line-height:1.45;color:var(--td-mute);max-width:20em}' +
  '.td-faq-grid{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.2fr);gap:40px}' +
  '.td-h2-faq{max-width:9em}' +
  '.td-acc{border-top:1px solid var(--td-line2)}' +
  '.td-q{border-bottom:1px solid var(--td-line2)}' +
  '.td-q-btn{display:flex;width:100%;align-items:center;justify-content:space-between;gap:16px;padding:18px 0;text-align:left;font-size:15px;font-weight:500;letter-spacing:-.01em;transition:color .3s}' +
  '.td-chev{flex:none;color:var(--td-mute);transition:transform .5s var(--td-ease)}' +
  '.td-q.is-open .td-chev{transform:rotate(180deg)}' +
  '.td-a{display:grid;grid-template-rows:0fr;transition:grid-template-rows .55s var(--td-ease)}' +
  '.td-q.is-open .td-a{grid-template-rows:1fr}' +
  '.td-a-in{overflow:hidden;min-height:0;visibility:hidden;transition:visibility 0s .55s}' +
  '.td-q.is-open .td-a-in{visibility:visible;transition-delay:0s}' +
  '.td-a-in p{padding:0 32px 20px 0;font-size:13.5px;line-height:1.6;color:var(--td-mute);opacity:0;transform:translateY(-6px);transition:opacity .4s,transform .5s var(--td-ease)}' +
  '.td-q.is-open .td-a-in p{opacity:1;transform:translateY(0);transition-delay:.12s}' +
  '.td-cta-sec{padding:clamp(70px,12vh,130px) 0 0}' +
  '.td-cta{--td-gx:24%;--td-gy:30%;position:relative;overflow:hidden;display:flex;justify-content:center;text-align:center;padding:clamp(56px,9vw,96px) var(--td-g);background:radial-gradient(42% 80% at var(--td-gx) var(--td-gy),var(--td-peach),transparent 72%),radial-gradient(60% 55% at 50% 112%,color-mix(in srgb,var(--td-red) 60%,var(--td-peach)),transparent 72%),linear-gradient(100deg,color-mix(in srgb,var(--td-peach) 45%,var(--td-page)),color-mix(in srgb,var(--td-peach) 12%,var(--td-page)) 75%)}' +
  '.td-cta-dots{position:absolute;left:0;right:0;bottom:0;height:46%;background-image:radial-gradient(circle,color-mix(in srgb,var(--td-red) 55%,transparent) 1px,transparent 1.6px);background-size:12px 12px;-webkit-mask-image:linear-gradient(to top,#000,transparent);mask-image:linear-gradient(to top,#000,transparent);opacity:.55}' +
  '.td-cta-in{position:relative;display:flex;flex-direction:column;align-items:center}' +
  '.td-h2-cta{max-width:none;font-size:clamp(30px,3.6vw,52px)}' +
  '.td-cta-sub{margin:16px 0 26px;max-width:42ch;font-size:14px;line-height:1.6;color:var(--td-mute)}' +
  '.td-foot{padding:clamp(60px,10vh,100px) 0 28px}' +
  '.td-foot-grid{display:grid;grid-template-columns:1.4fr repeat(4,minmax(0,1fr));gap:28px;align-items:start}' +
  '.td-foot-col{display:flex;flex-direction:column;gap:9px}' +
  '.td-foot-h{font-size:12.5px;font-weight:600;margin-bottom:4px}' +
  '.td-foot-a{font-size:12.5px;color:var(--td-mute);transition:color .3s;overflow-wrap:anywhere}' +
  '.td-foot-base{display:flex;justify-content:space-between;gap:16px;margin-top:64px;padding-top:18px;border-top:1px solid var(--td-line);color:var(--td-soft);font-size:9.5px}' +
  '@media (hover:hover) and (pointer:fine){' +
  '.td-strip:hover svg{transform:translateX(4px)}' +
  '.td-link:hover{color:var(--td-ink)}.td-link:hover::after{transform:scaleX(1);transform-origin:left}' +
  '.td-btn:hover .td-btn-l{background:var(--td-red-ink)}.td-btn-dark:hover .td-btn-l{background:var(--td-red-ink);color:#fff}' +
  '.td-btn:hover .td-btn-a svg{animation:td-nudge .55s var(--td-ease)}' +
  '.td-marquee:hover .td-track{animation-play-state:paused}' +
  '.td-client:hover{color:var(--td-ink)}' +
  '.td-node:hover{border-color:var(--td-red);box-shadow:0 10px 24px -14px rgba(229,69,43,.55)}' +
  '.td-col:hover{background:color-mix(in srgb,var(--td-card) 70%,transparent)}' +
  '.td-sign:hover{background:var(--td-red-ink)}' +
  '.td-col:hover .td-layer-0{transform:translateY(-8px)}.td-col:hover .td-layer-2{transform:translateY(8px)}' +
  '.td-q-btn:hover{color:var(--td-red-ink)}' +
  'a.td-foot-a:hover{color:var(--td-ink)}' +
  '}' +
  '@media (max-width:1180px){.td-ghost-4,.td-ghost-5{display:none}}' +
  '@media (max-width:980px){' +
  '.td-links,.td-nav-cta{display:none}.td-burger{display:block}' +
  '.td-cols{grid-template-columns:repeat(2,minmax(0,1fr));border-top:1px solid var(--td-line2)}' +
  '.td-col{border-bottom:1px solid var(--td-line2)}' +
  '.td-foot-grid{grid-template-columns:repeat(3,minmax(0,1fr))}.td-foot-grid>.td-logo{grid-column:1/-1}' +
  '.td-ghost-1,.td-ghost-3{display:none}' +
  '.td-statement::after{display:none}' +
  '}' +
  '@media (max-width:760px){' +
  '.td-par{display:none}' +
  '.td-panel-head{display:none}' +
  '.td-diagram{grid-template-columns:minmax(0,1fr);gap:46px;padding:26px 18px}' +
  '.td-dcol-l,.td-dcol-r{max-width:none;width:100%;justify-self:stretch}.td-dcol-l{gap:12px}' +
  '.td-statcard{min-height:0}.td-curve{width:100%;height:46%;opacity:.55}' +
  '.td-stat-copy{padding-bottom:180px}' +
  '.td-faq-grid{grid-template-columns:minmax(0,1fr);gap:26px}' +
  '}' +
  '@media (max-width:520px){' +
  '.td-h1{font-size:7.6vw}' +
  '.td-cols{grid-template-columns:minmax(0,1fr)}' +
  '.td-col-art{max-width:260px}' +
  '.td-stats{grid-template-columns:minmax(0,1fr)}' +
  '.td-foot-grid{grid-template-columns:repeat(2,minmax(0,1fr))}' +
  '.td-foot-base{flex-direction:column;gap:8px}' +
  '.td-ping{display:none}' +
  '}' +
  '@media (prefers-reduced-motion:reduce){' +
  '.td-root *,.td-root *::before,.td-root *::after{animation-duration:.01ms!important;animation-iteration-count:1!important;animation-delay:0s!important;transition-duration:.01ms!important;transition-delay:0s!important}' +
  '.td-pulses,.td-hub-ring,.td-pre{display:none}' +
  '}' +
  '@keyframes td-draw{to{stroke-dashoffset:0}}' +
  '@keyframes td-tile{from{opacity:0;transform:translate(var(--tx),var(--ty)) rotate(var(--r)) scale(.4)}to{opacity:1;transform:translate(0,0) rotate(0deg) scale(1)}}' +
  '@keyframes td-gridpan{to{background-position:calc(50% + 56px) calc(50% + 56px)}}' +
  '@keyframes td-breathe{from{opacity:.65;transform:translate(-50%,-50%) scale(.92)}to{opacity:1;transform:translate(-50%,-50%) scale(1.06)}}' +
  '@keyframes td-rise{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:translateY(0)}}' +
  '@keyframes td-fade{from{opacity:0}to{opacity:1}}' +
  '@keyframes td-drop{from{opacity:0;transform:translateY(-100%)}to{opacity:1;transform:translateY(0)}}' +
  '@keyframes td-float{from{transform:translateY(-6px)}to{transform:translateY(6px)}}' +
  '@keyframes td-ping{0%{box-shadow:0 0 0 0 rgba(229,69,43,.45)}80%,100%{box-shadow:0 0 0 14px rgba(229,69,43,0)}}' +
  '@keyframes td-blink{50%{opacity:.35}}' +
  '@keyframes td-spin{to{transform:rotate(360deg)}}' +
  '@keyframes td-slide{to{transform:translateX(-100%)}}' +
  '@keyframes td-ring{0%{opacity:.6;transform:scale(.9)}100%{opacity:0;transform:scale(1.35)}}' +
  '@keyframes td-chip{0%,30%,100%{border-color:var(--td-line2);color:var(--td-mute)}10%,22%{border-color:var(--td-red);color:var(--td-red-ink)}}' +
  '@keyframes td-nudge{0%{transform:translateX(0)}45%{transform:translateX(14px)}46%{transform:translateX(-14px)}100%{transform:translateX(0)}}'
