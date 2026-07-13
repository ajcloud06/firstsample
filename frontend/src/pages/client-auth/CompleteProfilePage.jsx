import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import Card from '@/components/ui/Card.jsx';
import Button from '@/components/ui/Button.jsx';
import { useClientAuth } from '@/contexts/ClientAuthContext.jsx';
import '@/styles/auth/auth.css';

function CompleteProfilePage() {
  const { completeProfile } = useClientAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await completeProfile(phone.trim());
      navigate(from ? `${from.pathname}${from.search}` : '/client/home');
    } catch {
      setError('Could not save your phone number. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <title>Add Your Phone — BookSlot</title>

      <Card className="auth-card">
        <h1 className="auth-card__title">One more thing</h1>
        <p className="auth-card__subtitle subtitle-fancy">We need your number to confirm bookings.</p>

        <form className="auth-form" onSubmit={handleSubmit}>
          {error && <div className="auth-form__error">{error}</div>}

          <div className="form-field">
            <label className="form-label" htmlFor="phone">Phone number</label>
            <input
              id="phone"
              type="tel"
              className="form-input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              autoComplete="tel"
              required
            />
          </div>

          <Button type="submit" variant="primary" size="lg" disabled={isSubmitting}>
            {isSubmitting ? 'Saving…' : 'Continue'}
          </Button>
        </form>
      </Card>
    </div>
  );
}

export default CompleteProfilePage;
