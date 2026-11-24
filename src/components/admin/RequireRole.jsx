import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'
import Spinner from '@/components/admin/Spinner'

// Gate for admin routes. `allow` lists the roles that may open the page; anyone signed in
// without one of them is sent back to the dashboard. This is a UX guard only — data access
// is enforced by RLS in the database.
export default function RequireRole({ allow = ['admin', 'staff'] }) {
  const { hasAccess, role, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="theme-admin flex min-h-dvh items-center justify-center bg-surface-muted">
        <Spinner />
      </div>
    )
  }

  if (!hasAccess) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />
  if (!allow.includes(role)) return <Navigate to="/admin" replace />

  return <Outlet />
}
