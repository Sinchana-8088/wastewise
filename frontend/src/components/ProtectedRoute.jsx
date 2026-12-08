
import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'

function ProtectedRoute({ children, allowedRole }) {
  const { user, isInitializing } = useAuth()

  // Wait until session restoration finishes
  if (isInitializing) {
    return (
      <div className="d-flex justify-content-center align-items-center min-vh-100">
        <div className="text-center">
          <div className="spinner-border text-success"></div>
          <p className="mt-3">Restoring your session...</p>
        </div>
      </div>
    )
  }

  // Redirect logged-out users
  if (!user) {
    return <Navigate to="/login" replace />
  }

  // Check user role
  if (allowedRole && user.role !== allowedRole) {
    return <Navigate to="/login" replace />
  }

  return children
}

export default ProtectedRoute
