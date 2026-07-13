import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useClientAuth } from '@/contexts/ClientAuthContext.jsx';

function ClientProtectedRoute({ requirePhone = true }) {
  const { session, clientProfile, isLoading } = useClientAuth();
  const location = useLocation();

  if (isLoading) {
    return null;
  }

  // Carries the originally-requested page through login (and, if needed,
  // the phone-completion step) so e.g. clicking "Book Now" while logged out
  // lands you back on the barber you were trying to reach, not just /client/home.
  if (!session || !clientProfile) {
    return <Navigate to="/client/login" state={{ from: location }} replace />;
  }

  if (requirePhone && !clientProfile.phone) {
    return <Navigate to="/client/complete-profile" state={{ from: location }} replace />;
  }

  return <Outlet />;
}

export default ClientProtectedRoute;
