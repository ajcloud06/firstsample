import { useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import Card from '@/components/ui/Card.jsx';
import ClientAuthPanel from '@/components/client-auth/ClientAuthPanel.jsx';
import { useClientAuth } from '@/contexts/ClientAuthContext.jsx';
import '@/styles/auth/auth.css';

function ClientLoginPage() {
  const { session, clientProfile, isLoading } = useClientAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;

  // Drives navigation for every sign-in path this page offers (password,
  // Google's redirect-back, and phone) — all of them just update session/
  // clientProfile in context, so reacting to that here covers all three
  // without each needing its own navigation call. Returns to wherever the
  // client was headed (e.g. a specific barber page) when they got bounced
  // here, instead of always dropping them at /client/home.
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
      <title>Log In — BookSlot</title>

      <Card className="auth-card">
        <h1 className="auth-card__title">Welcome back</h1>
        <p className="auth-card__subtitle subtitle-fancy">Log in to book your next appointment.</p>

        <ClientAuthPanel onAuthenticated={() => {}} />

        <div className="auth-card__footer" style={{ marginTop: '0.5rem' }}>
          Own a barbershop? <Link to="/login">Manager Login</Link>
        </div>
      </Card>
    </div>
  );
}

export default ClientLoginPage;
