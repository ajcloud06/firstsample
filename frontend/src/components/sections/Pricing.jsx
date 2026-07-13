import { Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import Card from '@/components/ui/Card.jsx';
import ScrollReveal from '@/components/animations/ScrollReveal.jsx';
import { cn } from '@/utils/cn.js';
import '@/styles/sections/pricing.css';

const TIERS = [
  {
    name: 'Starter',
    price: '$0',
    caption: 'Free forever, no credit card required',
    features: ['1 chair / 1 barber', 'Public booking page', 'Email reminders', 'Basic client list'],
    cta: 'Get Started Free',
    featured: false,
  },
  {
    name: 'Growth',
    price: '$39',
    caption: '14-day free trial, cancel anytime',
    features: [
      'Up to 5 barbers',
      'SMS + email reminders',
      'Real-time calendar sync',
      'Client management dashboard',
      'Booking analytics',
      'Priority email support',
    ],
    cta: 'Start Free Trial',
    featured: true,
  },
  {
    name: 'Pro',
    price: '$89',
    caption: '14-day free trial, cancel anytime',
    features: [
      'Unlimited barbers & chairs',
      'Multi-location support',
      'Advanced analytics & reporting',
      'Custom branding',
      'Priority phone support',
    ],
    cta: 'Start Free Trial',
    featured: false,
  },
];

/**
 * Pricing — plans for barbershops signing up (business side), not the
 * client booking flow. All CTAs route to /register.
 */
function Pricing() {
  return (
    <section id="pricing" className="pricing" aria-label="Pricing plans">
      <div className="pricing__inner">
        <ScrollReveal>
          <div className="pricing__header">
            <span className="pricing__eyebrow">Pricing</span>
            <h2 className="pricing__title">Simple plans for every shop</h2>
            <p className="pricing__subtitle">Start free. Upgrade when you grow.</p>
          </div>
        </ScrollReveal>

        <div className="pricing__grid">
          {TIERS.map((tier, index) => (
            <ScrollReveal key={tier.name} delay={index * 0.1}>
              <Card
                className={cn(
                  'pricing-card',
                  tier.featured && 'pricing-card--featured card-selectable card--selected'
                )}
              >
                {tier.featured && <span className="pricing-card__badge">Most Popular</span>}
                <h3 className="pricing-card__name">{tier.name}</h3>
                <p className="pricing-card__price">
                  <span className="pricing-card__price-amount">{tier.price}</span>
                  <span className="pricing-card__price-period">/mo</span>
                </p>
                <p className="pricing-card__caption">{tier.caption}</p>
                <ul className="pricing-card__features">
                  {tier.features.map((feature) => (
                    <li key={feature}>
                      <Check size={16} aria-hidden="true" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <Link
                  to="/register"
                  className={cn(
                    'btn',
                    tier.featured ? 'btn-primary' : 'btn-secondary',
                    'btn-md',
                    'pricing-card__cta'
                  )}
                >
                  {tier.cta}
                </Link>
              </Card>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Pricing;
