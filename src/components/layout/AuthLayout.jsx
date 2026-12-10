import { Link } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { SyncSpaceMark } from '../ui/WorkspaceUI'

export default function AuthLayout({
  bannerText,
  altLinkTo,
  altLinkLabel,
  cardTag,
  cardMeta,
  stepLabel,
  title,
  subtitle,
  dotColor = 'bg-[var(--td-green)]',
  footerPrompt,
  children,
}) {
  return (
    <div className="min-h-screen bg-[var(--td-frame)] p-[clamp(8px,2.4vw,34px)] flex flex-col">
      <div className="flex-1 bg-[var(--td-page)] text-[var(--td-ink)] flex flex-col">
        <div className="min-h-[30px] px-4 py-1.5 bg-[var(--td-mint)] text-[var(--td-mint-ink)] text-xs font-medium flex items-center justify-center text-center">
          <span>{bannerText}</span>
        </div>

        <header className="border-b border-[color:var(--td-line)]">
          <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 font-semibold text-[17px] tracking-tight text-[var(--td-ink)]"
            >
              <SyncSpaceMark />
              <span>SyncSpace</span>
            </Link>

            <div className="flex items-center gap-5">
              <Link
                to="/"
                className="td-mono-label inline-flex items-center gap-1.5 text-[var(--td-mute)] hover:text-[var(--td-ink)] transition-colors"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Home
              </Link>
              <Link
                to={altLinkTo}
                className="td-mono-label text-[var(--td-red-ink)] hover:text-[var(--td-ink)] transition-colors"
              >
                {altLinkLabel}
              </Link>
            </div>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center px-4 py-12 sm:py-16">
          <div className="w-full max-w-md">
            <div className="bg-[var(--td-card)] border border-[color:var(--td-line2)] shadow-[0_30px_60px_-30px_rgba(60,30,10,0.28)]">
              <div className="px-6 py-3.5 border-b border-[color:var(--td-line)] flex items-center justify-between text-[var(--td-mute)]">
                <span className="td-mono-label flex items-center gap-2">
                  <span className={`h-2 w-2 rounded-full ${dotColor}`} />
                  {cardTag}
                </span>
                <span className="td-mono-label text-[var(--td-soft)]">
                  {cardMeta}
                </span>
              </div>

              <div className="p-6 sm:p-8">
                <div className="mb-6">
                  <p className="td-mono-label text-[var(--td-mute)]">
                    {stepLabel}
                  </p>
                  <h1 className="mt-2 text-2xl font-medium tracking-tight text-[var(--td-ink)]">
                    {title}
                  </h1>
                  <p className="mt-2 text-sm text-[var(--td-mute)] leading-relaxed">
                    {subtitle}
                  </p>
                </div>

                {children}

                <div className="mt-6 pt-5 border-t border-[color:var(--td-line)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--td-mute)]">
                  <span>{footerPrompt}</span>
                  <Link
                    to={altLinkTo}
                    className="td-mono-label text-[var(--td-red-ink)] hover:text-[var(--td-ink)] transition-colors"
                  >
                    {altLinkLabel}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  )
}
