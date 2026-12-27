import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { rotaInicialPorPapel, useAuth } from '../contexts/auth'
import type { PapelUsuario } from '../types/api'

interface ProtectedRouteProps {
  allowedRoles?: PapelUsuario[]
}

export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { user, isAuthenticated } = useAuth()
  const location = useLocation()

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.papel)) {
    return <Navigate to={rotaInicialPorPapel(user.papel)} replace />
  }

  return <Outlet />
}
