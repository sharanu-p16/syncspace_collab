import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import AuthLayout from '../components/layout/AuthLayout'
import { useAuth } from '../context/AuthContext'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function LoginPage() {
  const { user, loading, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const redirectTo = location.state?.from?.pathname || '/workspaces'

  if (!loading && user) {
    return <Navigate to={redirectTo} replace />
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setErrorMsg('')

    const trimmedEmail = email.trim()
    if (!EMAIL_REGEX.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid work email address.')
      return
    }
    if (!password) {
      setErrorMsg('Please enter your password.')
      return
    }

    setSubmitting(true)
    try {
      const { error } = await signIn({ email: trimmedEmail, password })
      if (error) {
        setErrorMsg(error.message || 'Invalid email or password.')
        return
      }
      navigate(redirectTo, { replace: true })
    } catch {
      setErrorMsg('Unable to sign in right now. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      bannerText="SyncSpace Protected Workspace · Unauthenticated visitors are redirected here automatically"
      altLinkTo="/signup"
      altLinkLabel="Create Account"
      cardTag="Workspace Access"
      cardMeta="Supabase Auth"
      stepLabel="01 / Sign In"
      title="Sign in to SyncSpace"
      subtitle="Enter your workspace credentials to access real-time channels, Kanban task boards, and the Cloud File Vault."
      dotColor="bg-[var(--td-green)]"
      footerPrompt="New to SyncSpace?"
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

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="td-mono-label block text-[var(--td-mute)] mb-2"
          >
            Work Email
          </label>
          <div className="relative">
            <Mail className="h-4 w-4 text-[var(--td-soft)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="login-email"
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
            htmlFor="login-password"
            className="td-mono-label block text-[var(--td-mute)] mb-2"
          >
            Password
          </label>
          <div className="relative">
            <Lock className="h-4 w-4 text-[var(--td-soft)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              required
              disabled={submitting}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                if (errorMsg) setErrorMsg('')
              }}
              placeholder="Enter your password"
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
              {submitting ? 'Signing In...' : 'Sign In'}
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
