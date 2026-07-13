import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext.jsx';

function ProtectedRoute() {
  const { session, profile, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }

  if (!session || !profile) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
