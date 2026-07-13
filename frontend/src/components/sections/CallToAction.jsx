import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import ScrollReveal from '@/components/animations/ScrollReveal.jsx';
import '@/styles/sections/cta.css';

/**
 * CallToAction — final conversion push before the footer. Reuses the same
 * primary-gradient glow language as the Hero to bookend the page.
 */
function CallToAction() {
  return (
    <section className="cta" aria-label="Get started">
      <div className="cta__inner">
        <ScrollReveal>
          <div className="cta__glow" aria-hidden="true" />
          <div className="cta__content">
            <h2 className="cta__title">Ready to book your next appointment?</h2>
            <p className="cta__subtitle">
              Join thousands of clients who skip the phone tag and book in seconds.
            </p>
            <div className="cta__actions">
              <Link to="/client/barbers" className="btn btn-primary btn-lg">
                Book Now
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link to="/register" className="btn btn-secondary btn-lg">
                List Your Shop
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}

export default CallToAction;
