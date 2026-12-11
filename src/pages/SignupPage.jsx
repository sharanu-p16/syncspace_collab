import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  User,
} from 'lucide-react'
import AuthLayout from '../components/layout/AuthLayout'
import { useAuth } from '../context/AuthContext'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function SignupPage() {
  const { user, loading, signUp } = useAuth()
  const navigate = useNavigate()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [infoMsg, setInfoMsg] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (!loading && user) {
    return <Navigate to="/workspaces" replace />
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setErrorMsg('')
    setInfoMsg('')

    const trimmedName = fullName.trim()
    const trimmedEmail = email.trim()

    if (trimmedName.length < 2) {
      setErrorMsg('Please enter your full name (minimum 2 characters).')
      return
    }
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid work email address.')
      return
    }
    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters long.')
      return
    }

    setSubmitting(true)
    try {
      const { data, error } = await signUp({
        fullName: trimmedName,
        email: trimmedEmail,
        password,
      })

      if (error) {
        setErrorMsg(error.message || 'Unable to create account.')
        return
      }

      if (data?.session) {
        navigate('/workspaces', { replace: true })
        return
      }

      setInfoMsg(
        'Account created. Please verify your email address from your inbox, then sign in.',
      )
    } catch {
      setErrorMsg('Unable to create your account right now. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      bannerText="SyncSpace Onboarding · Organise channels, Kanban boards, and shared files under PostgreSQL RLS"
      altLinkTo="/login"
      altLinkLabel="Sign In"
      cardTag="New Account"
      cardMeta="RBAC Ready"
      stepLabel="01 / Register"
      title="Create your SyncSpace account"
      subtitle="Set up your profile to launch team channels, collaborate on tasks, and share files securely."
      dotColor="bg-[var(--td-red)]"
      footerPrompt="Already have an account?"
    >
      {errorMsg && (
        <div
          role="alert"
          className="mb-5 p-3.5 border border-[color:var(--td-red)] bg-[var(--td-peach)]/40 text-xs text-[var(--td-red-ink)] flex items-start gap-2.5"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {infoMsg && (
        <div
          role="status"
          className="mb-5 p-3.5 border border-[color:var(--td-line2)] bg-[var(--td-mint)]/60 text-xs text-[var(--td-mint-ink)] flex items-start gap-2.5"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="space-y-1.5">
            <p>{infoMsg}</p>
            <Link
              to="/login"
              className="td-mono-label inline-block underline underline-offset-2 text-[var(--td-mint-ink)]"
            >
              Proceed to Sign In
            </Link>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="signup-name"
            className="td-mono-label block text-[var(--td-mute)] mb-2"
          >
            Full Name
          </label>
          <div className="relative">
            <User className="h-4 w-4 text-[var(--td-soft)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="signup-name"
              type="text"
              required
              disabled={submitting}
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value)
                if (errorMsg) setErrorMsg('')
              }}
              placeholder="Enter your full name"
              className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[var(--td-page)]/50 border border-[color:var(--td-line2)] text-[var(--td-ink)] placeholder:text-[var(--td-soft)] focus:outline-none focus:border-[var(--td-red)] transition-colors disabled:opacity-60"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="signup-email"
            className="td-mono-label block text-[var(--td-mute)] mb-2"
          >
            Work Email
          </label>
          <div className="relative">
            <Mail className="h-4 w-4 text-[var(--td-soft)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="signup-email"
              type="email"
              required
              disabled={submitting}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value)
                if (errorMsg) setErrorMsg('')
              }}
              placeholder="name@company.com"
              className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-[var(--td-page)]/50 border border-[color:var(--td-line2)] text-[var(--td-ink)] placeholder:text-[var(--td-soft)] focus:outline-none focus:border-[var(--td-red)] transition-colors disabled:opacity-60"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="signup-password"
            className="td-mono-label block text-[var(--td-mute)] mb-2"
          >
            Password
          </label>
          <div className="relative">
            <Lock className="h-4 w-4 text-[var(--td-soft)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              disabled={submitting}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                if (errorMsg) setErrorMsg('')
              }}
              placeholder="Minimum 6 characters"
              className="w-full pl-10 pr-11 py-2.5 text-sm bg-[var(--td-page)]/50 border border-[color:var(--td-line2)] text-[var(--td-ink)] placeholder:text-[var(--td-soft)] focus:outline-none focus:border-[var(--td-red)] transition-colors disabled:opacity-60"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-1.5 cursor-pointer text-[var(--td-mute)] hover:text-[var(--td-ink)] transition-colors"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="td-auth-btn disabled:opacity-60 disabled:pointer-events-none"
          >
            <span className="td-auth-btn-l">
              {submitting ? 'Creating Account...' : 'Create Account'}
            </span>
            <span className="td-auth-btn-a">
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </button>
        </div>
      </form>
    </AuthLayout>
  )
}
