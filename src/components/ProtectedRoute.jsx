import { Navigate } from 'react-router-dom'
import { getTenantSlug } from '../api/adminApis'

export default function ProtectedRoute({ children }) {
  const token = localStorage.getItem('admin_token')
  if (!token) {
    return <Navigate to="/login" replace />
  }

  try {
    const activeSlug = getTenantSlug()
    const rawUser = localStorage.getItem('admin_user')
    const parsedUser = rawUser ? JSON.parse(rawUser) : null
    if (activeSlug && parsedUser?.tenantSlug && parsedUser.tenantSlug !== activeSlug) {
      localStorage.removeItem('admin_token')
      localStorage.removeItem('admin_user')
      return <Navigate to="/login" replace />
    }
  } catch {}

  return children
}
