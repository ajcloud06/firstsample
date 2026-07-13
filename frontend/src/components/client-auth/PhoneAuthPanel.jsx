import { useState } from 'react';
import Button from '@/components/ui/Button.jsx';
import { useClientAuth } from '@/contexts/ClientAuthContext.jsx';

/**
 * PhoneAuthPanel — two-step phone+name sign-in, structured so real OTP can
 * replace each step's internals later without reworking the flow:
 *
 *   1. Details  — collects name+phone. (Future: fires signInWithOtp here.)
 *   2. Verify   — currently a visible stub ("coming soon"), not an instant
 *      auto-skip, so the seam is obvious. (Future: real code entry, calling
 *      verifyOtp instead of confirmPhoneLogin.)
 *
 * @param {(profile: object) => void} onAuthenticated
 */
function PhoneAuthPanel({ onAuthenticated }) {
  const { confirmPhoneLogin } = useClientAuth();
  const [step, setStep] = useState('details');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleDetailsSubmit(event) {
    event.preventDefault();
    setError('');
    setStep('verify');
  }

  async function handleConfirm() {
    setError('');
    setIsSubmitting(true);
    try {
      const profile = await confirmPhoneLogin({ name: name.trim(), phone: phone.trim() });
      onAuthenticated(profile);
    } catch {
      setError('Could not sign you in. Try again.');
    } finally {
      setIsSubmitting(false);
    }
  }

  if (step === 'verify') {
    return (
      <div className="auth-form">
        <p className="auth-card__subtitle subtitle-fancy">
          We&apos;ll text a code to <strong>{phone}</strong>.
        </p>
        <div className="empty-state" style={{ textAlign: 'left', padding: '0.75rem 0' }}>
          OTP verification is coming soon — for now, continuing skips that check.
        </div>
        {error && <div className="auth-form__error">{error}</div>}
        <Button type="button" variant="primary" size="lg" disabled={isSubmitting} onClick={handleConfirm}>
          {isSubmitting ? 'Signing in…' : 'Continue'}
        </Button>
        <button
          type="button"
          className="icon-btn"
          style={{ marginTop: '0.75rem' }}
          onClick={() => setStep('details')}
        >
          Back
        </button>
      </div>
    );
  }

  return (
    <form className="auth-form" onSubmit={handleDetailsSubmit}>
      {error && <div className="auth-form__error">{error}</div>}
      <div className="form-field">
        <label className="form-label" htmlFor="phone-auth-name">Full name</label>
        <input
          id="phone-auth-name"
          className="form-input"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="name"
          required
        />
      </div>
      <div className="form-field">
        <label className="form-label" htmlFor="phone-auth-phone">Phone number</label>
        <input
          id="phone-auth-phone"
          type="tel"
          className="form-input"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          autoComplete="tel"
          required
        />
      </div>
      <Button type="submit" variant="primary" size="lg">Continue</Button>
    </form>
  );
}

export default PhoneAuthPanel;
