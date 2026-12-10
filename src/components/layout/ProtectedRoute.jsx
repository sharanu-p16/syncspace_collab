import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { SyncSpaceMark } from '../ui/WorkspaceUI'

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--td-frame)] p-[clamp(8px,2.4vw,34px)] flex flex-col">
        <div className="flex-1 bg-[var(--td-page)] text-[var(--td-ink)] flex flex-col items-center justify-center p-6 text-center">
          <div className="bg-[var(--td-card)] border border-[color:var(--td-line2)] px-8 py-7 flex flex-col items-center gap-3 shadow-[0_30px_60px_-30px_rgba(60,30,10,0.24)]">
            <SyncSpaceMark size={26} />
            <p className="td-mono-label text-[var(--td-mute)]">
              Verifying Workspace Session...
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return children
}
