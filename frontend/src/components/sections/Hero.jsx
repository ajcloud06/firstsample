import { Star, ArrowRight, PlayCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import FadeIn from '@/components/animations/FadeIn.jsx';
import SlideUp from '@/components/animations/SlideUp.jsx';
import AnimatedCounter from '@/components/animations/AnimatedCounter.jsx';
import FloatingBackground from '@/components/animations/FloatingBackground.jsx';
import '@/styles/sections/hero.css';

const STATS = [
  { value: 12000, suffix: '+', label: 'Appointments Booked' },
  { value: 850, suffix: '+', label: 'Partner Shops' },
  { value: 98, suffix: '%', label: 'Customer Satisfaction' },
];

/**
 * Hero — the first section visitors see. Combines the floating animated
 * background, staggered text/CTA entrance, trust indicators, animated
 * stat counters, and the animated clipper-fade illustration.
 */
function Hero() {
  return (
    <section id="home" className="hero" aria-label="Introduction">
      <FloatingBackground />

      <div className="hero__inner">
        <div>
          <FadeIn>
            <span className="hero__badge">
              <span className="hero__badge-dot" aria-hidden="true" />
              Now live for barbershops
            </span>
          </FadeIn>

          <SlideUp delay={0.1}>
            <h1 className="hero__headline">
              Book Your Next Appointment{' '}
              <span className="hero__headline-gradient">in Seconds</span>
            </h1>
          </SlideUp>

          <SlideUp delay={0.2}>
            <p className="hero__subtext">Find your barber. Book instantly. No calls, no waiting.</p>
          </SlideUp>

          <SlideUp delay={0.3}>
            <div className="hero__actions">
              <Link to="/client/barbers" className="btn btn-primary btn-lg">
                Book Now
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <a href="#how-it-works" className="btn btn-secondary btn-lg">
                <PlayCircle size={18} aria-hidden="true" />
                See How It Works
              </a>
            </div>
          </SlideUp>

          <SlideUp delay={0.4}>
            <div className="hero__trust">
              <div className="hero__avatars" aria-hidden="true">
                <span className="hero__avatar">JD</span>
                <span className="hero__avatar">MK</span>
                <span className="hero__avatar">AS</span>
                <span className="hero__avatar">+</span>
              </div>
              <div>
                <div className="hero__rating" aria-hidden="true">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={14} fill="currentColor" strokeWidth={0} />
                  ))}
                </div>
                <span className="hero__trust-text">
                  Rated 4.9/5 by 3,200+ customers
                </span>
              </div>
            </div>
          </SlideUp>
        </div>
      </div>

      <div className="hero__stats">
        {STATS.map((stat, index) => (
          <SlideUp key={stat.label} delay={0.5 + index * 0.1}>
            <div className="hero__stat">
              <AnimatedCounter
                value={stat.value}
                suffix={stat.suffix}
                className="hero__stat-value"
              />
              <span className="hero__stat-label">{stat.label}</span>
            </div>
          </SlideUp>
        ))}
      </div>
    </section>
  );
}

export default Hero;