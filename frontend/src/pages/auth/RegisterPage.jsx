import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import Card from '@/components/ui/Card.jsx';
import Button from '@/components/ui/Button.jsx';
import { useAuth } from '@/contexts/AuthContext.jsx';
import '@/styles/auth/auth.css';

const INITIAL_FORM = { name: '', businessName: '', email: '', password: '' };

function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleChange(field) {
    return (event) => setForm((f) => ({ ...f, [field]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      await register(form);
      navigate('/dashboard');
    } catch (err) {
      if (err.message === 'EMAIL_CONFIRMATION_REQUIRED') {
        setError('Check your email to confirm your account, then log in.');
      } else {
        setError(err.message || 'Could not create your account.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <title>Sign Up — BookSlot</title>

      <Card className="auth-card">
        <h1 className="auth-card__title">List your business</h1>
        <p className="auth-card__subtitle">Create your barber account to start managing bookings.</p>

        <form className="auth-form" onSubmit={handleSubmit}>
          {error && <div className="auth-form__error">{error}</div>}

          <div className="form-field">
            <label className="form-label" htmlFor="name">Your name</label>
            <input
              id="name"
              className="form-input"
              value={form.name}
              onChange={handleChange('name')}
              autoComplete="name"
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="businessName">Business name</label>
            <input
              id="businessName"
              className="form-input"
              value={form.businessName}
              onChange={handleChange('businessName')}
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              className="form-input"
              value={form.email}
              onChange={handleChange('email')}
              autoComplete="email"
              required
            />
          </div>

          <div className="form-field">
            <label className="form-label" htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="form-input"
              value={form.password}
              onChange={handleChange('password')}
              autoComplete="new-password"
              minLength={8}
              required
            />
          </div>

          <Button type="submit" variant="primary" size="lg" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account…' : 'Create Account'}
          </Button>
        </form>

        <div className="auth-card__footer">
          Already have an account? <Link to="/login">Log in</Link>
        </div>
      </Card>
    </div>
  );
}

export default RegisterPage;
