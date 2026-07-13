import { useState } from 'react';
import { cn } from '@/utils/cn.js';
import Button from '@/components/ui/Button.jsx';
import PhoneAuthPanel from './PhoneAuthPanel.jsx';
import { useClientAuth } from '@/contexts/ClientAuthContext.jsx';

const METHOD = { EMAIL: 'email', PHONE: 'phone' };
const MODE = { LOGIN: 'login', REGISTER: 'register' };

// A short curated list, not a full ISO country picker — Morocco first/default
// since that's this shop's primary market, plus a few common others.
const COUNTRY_CODES = [
  { code: '+212', label: 'Morocco (+212)' },
  { code: '+33', label: 'France (+33)' },
  { code: '+34', label: 'Spain (+34)' },
  { code: '+44', label: 'UK (+44)' },
  { code: '+1', label: 'US/Canada (+1)' },
];

/**
 * ClientAuthPanel — the shared client sign-in/sign-up guts: email+password
 * (with a login/register toggle, phone+country-code collected on register),
 * "Continue with Google", and phone+name (via PhoneAuthPanel) as a third
 * option. Used both as the full content of ClientLoginPage/ClientRegisterPage
 * and inline inside BarberDetailPage's booking flow, so it takes no
 * page-level chrome (title/card) of its own.
 *
 * @param {(profile: object) => void} onAuthenticated
 * @param {'login'|'register'} initialMode
 * @param {string} [googleRedirectPath] - overrides where Google sends the
 *   browser back to; omit to use the default (the standalone login page).
 */
function ClientAuthPanel({ onAuthenticated, initialMode = MODE.LOGIN, googleRedirectPath }) {
  const { login, register, loginWithGoogle } = useClientAuth();
  const [method, setMethod] = useState(METHOD.EMAIL);
  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [countryCode, setCountryCode] = useState(COUNTRY_CODES[0].code);
  const [localPhone, setLocalPhone] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleEmailSubmit(event) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      const profile =
        mode === MODE.LOGIN
          ? await login(email, password)
          : await register({ name, email, password, phone: `${countryCode}${localPhone.trim()}` });
      onAuthenticated(profile);
    } catch (err) {
      if (err.message === 'EMAIL_CONFIRMATION_REQUIRED') {
        setError('Check your email to confirm your account, then log in.');
      } else if (mode === MODE.REGISTER) {
        setError(err.message || 'Could not create your account.');
      } else {
        setError('Invalid email or password.');
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleGoogleLogin() {
    setError('');
    try {
      await loginWithGoogle(googleRedirectPath);
    } catch {
      setError('Could not start Google sign-in.');
    }
  }

  return (
    <div>
      <div className="auth-method-toggle">
        <button
          type="button"
          className={cn('auth-method-toggle__btn', method === METHOD.EMAIL && 'auth-method-toggle__btn--active')}
          onClick={() => setMethod(METHOD.EMAIL)}
        >
          Email
        </button>
        <button
          type="button"
          className={cn('auth-method-toggle__btn', method === METHOD.PHONE && 'auth-method-toggle__btn--active')}
          onClick={() => setMethod(METHOD.PHONE)}
        >
          Phone
        </button>
      </div>

      {method === METHOD.EMAIL ? (
        <>
          <form className="auth-form" onSubmit={handleEmailSubmit}>
            {error && <div className="auth-form__error">{error}</div>}

            {mode === MODE.REGISTER && (
              <>
                <div className="form-field">
                  <label className="form-label" htmlFor="panel-name">Your name</label>
                  <input
                    id="panel-name"
                    className="form-input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    required
                  />
                </div>

                <div className="form-field">
                  <label className="form-label" htmlFor="panel-phone">Phone number</label>
                  <div className="phone-input-group">
                    <select
                      className="form-input phone-input-group__code"
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      aria-label="Country code"
                    >
                      {COUNTRY_CODES.map((c) => (
                        <option key={c.code} value={c.code}>{c.label}</option>
                      ))}
                    </select>
                    <input
                      id="panel-phone"
                      type="tel"
                      className="form-input"
                      value={localPhone}
                      onChange={(e) => setLocalPhone(e.target.value)}
                      autoComplete="tel-national"
                      required
                    />
                  </div>
                </div>
              </>
            )}

            <div className="form-field">
              <label className="form-label" htmlFor="panel-email">Email</label>
              <input
                id="panel-email"
                type="email"
                className="form-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div className="form-field">
              <label className="form-label" htmlFor="panel-password">Password</label>
              <input
                id="panel-password"
                type="password"
                className="form-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === MODE.LOGIN ? 'current-password' : 'new-password'}
                minLength={mode === MODE.REGISTER ? 8 : undefined}
                required
              />
            </div>

            <Button type="submit" variant="primary" size="lg" disabled={isSubmitting}>
              {isSubmitting
                ? mode === MODE.LOGIN ? 'Logging in…' : 'Creating account…'
                : mode === MODE.LOGIN ? 'Log In' : 'Create Account'}
            </Button>
          </form>

          <Button
            type="button"
            variant="secondary"
            size="lg"
            onClick={handleGoogleLogin}
            style={{ width: '100%', marginTop: '0.75rem' }}
          >
            Continue with Google
          </Button>

          <div className="auth-card__footer">
            {mode === MODE.LOGIN ? (
              <>
                Don&apos;t have an account?{' '}
                <button type="button" className="auth-link" onClick={() => setMode(MODE.REGISTER)}>Sign up</button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button type="button" className="auth-link" onClick={() => setMode(MODE.LOGIN)}>Log in</button>
              </>
            )}
          </div>
        </>
      ) : (
        <PhoneAuthPanel onAuthenticated={onAuthenticated} />
      )}
    </div>
  );
}

export default ClientAuthPanel;
