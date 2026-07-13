import { useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import Card from '@/components/ui/Card.jsx';
import ClientAuthPanel from '@/components/client-auth/ClientAuthPanel.jsx';
import { useClientAuth } from '@/contexts/ClientAuthContext.jsx';
import '@/styles/auth/auth.css';

function ClientRegisterPage() {
  const { session, clientProfile, isLoading } = useClientAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;

  // Registration now collects phone up front (see ClientAuthPanel), so this
  // normally goes straight to `from`/home; the complete-profile fallback
  // only still applies to Google (which never collects phone).
  useEffect(() => {
    if (isLoading || !session || !clientProfile) return;
    if (clientProfile.phone) {
      navigate(from ? `${from.pathname}${from.search}` : '/client/home', { replace: true });
    } else {
      navigate('/client/complete-profile', { state: { from }, replace: true });
    }
  }, [isLoading, session, clientProfile, navigate, from]);

  return (
    <div className="auth-page">
      <title>Sign Up — BookSlot</title>

      <Card className="auth-card">
        <h1 className="auth-card__title">Create your account</h1>
        <p className="auth-card__subtitle subtitle-fancy">Book trusted barbers near you.</p>

        <ClientAuthPanel initialMode="register" onAuthenticated={() => {}} />

        <div className="auth-card__footer">
          Already have an account? <Link to="/client/login">Log in</Link>
        </div>
      </Card>
    </div>
  );
}

export default ClientRegisterPage;
