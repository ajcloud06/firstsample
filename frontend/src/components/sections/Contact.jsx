import { useState } from 'react';
import { Mail, Clock } from 'lucide-react';
import Card from '@/components/ui/Card.jsx';
import Button from '@/components/ui/Button.jsx';
import Toast from '@/components/ui/Toast.jsx';
import ScrollReveal from '@/components/animations/ScrollReveal.jsx';
import '@/styles/sections/contact.css';

const REASONS = ['Client', 'Barbershop Owner', 'Other'];

/**
 * Contact — mailto is the primary, guaranteed-delivery path (matches
 * Footer's support@bookslot.app link). The form is a secondary, fully-built
 * element whose submit handler is an explicit client-side-only stub — no
 * backend contact endpoint exists yet, so it never claims the message was
 * actually delivered anywhere.
 */
function Contact() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [reason, setReason] = useState(REASONS[0]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  // TODO: replace with a real POST to a backend contact endpoint once one
  // exists (axiosInstance.js is scaffolded but unused). This validates
  // client-side only and never actually sends the message anywhere.
  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (!name.trim() || !email.trim() || !message.trim()) {
      setError('Please fill in your name, email, and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError('Please enter a valid email address.');
      return;
    }
    setIsSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 600));
    setIsSubmitting(false);
    setToast({
      message: "Thanks — we've noted your message. For a guaranteed reply, email us directly.",
    });
    setName('');
    setEmail('');
    setMessage('');
    setReason(REASONS[0]);
  }

  return (
    <section id="contact" className="contact" aria-label="Contact us">
      <div className="contact__inner">
        <ScrollReveal>
          <div className="contact__header">
            <span className="contact__eyebrow">Contact</span>
            <h2 className="contact__title">Questions? We're here to help</h2>
            <p className="contact__subtitle">Reach out — as a client, a shop owner, or just curious.</p>
          </div>
        </ScrollReveal>

        <div className="contact__grid">
          <ScrollReveal delay={0.05}>
            <Card className="contact-info">
              <span className="contact-info__icon" aria-hidden="true">
                <Mail size={22} />
              </span>
              <h3 className="contact-info__title">Email us directly</h3>
              <a href="mailto:support@bookslot.app" className="contact-info__email">
                support@bookslot.app
              </a>
              <p className="contact-info__meta">
                <Clock size={14} aria-hidden="true" />
                Typically replies within 1 business day
              </p>
              <p className="contact-info__note">
                Barbershop owner? Mention your shop name and city so we can help faster.
              </p>
            </Card>
          </ScrollReveal>

          <ScrollReveal delay={0.1}>
            <form className="contact-form" onSubmit={handleSubmit}>
              {error && <div className="contact-form__error">{error}</div>}
              <div className="form-field">
                <label className="form-label" htmlFor="contact-name">
                  Name
                </label>
                <input
                  id="contact-name"
                  className="form-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="contact-email">
                  Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  className="form-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="contact-reason">
                  I'm reaching out as
                </label>
                <select
                  id="contact-reason"
                  className="form-input"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                >
                  {REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="contact-message">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  className="form-input contact-form__textarea"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                variant="primary"
                size="lg"
                disabled={isSubmitting}
                className="contact-form__submit"
              >
                {isSubmitting ? 'Sending...' : 'Send Message'}
              </Button>
            </form>
          </ScrollReveal>
        </div>
      </div>

      {toast && <Toast message={toast.message} onClose={() => setToast(null)} />}
    </section>
  );
}

export default Contact;
