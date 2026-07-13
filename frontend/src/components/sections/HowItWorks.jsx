import { Search, CalendarCheck, Sparkles } from 'lucide-react';
import ScrollReveal from '@/components/animations/ScrollReveal.jsx';
import '@/styles/sections/how-it-works.css';

const STEPS = [
  {
    icon: Search,
    title: 'Find',
    description: 'Search shops near you, filter by service, and compare barbers and ratings.',
  },
  {
    icon: CalendarCheck,
    title: 'Book',
    description: 'Pick an open time slot and confirm instantly — no calls, no waiting on hold.',
  },
  {
    icon: Sparkles,
    title: 'Enjoy',
    description: "Show up and get your service — we'll handle the reminders along the way.",
  },
];

function HowItWorks() {
  return (
    <section id="how-it-works" className="how-it-works" aria-label="How it works">
      <div className="how-it-works__inner">
        <ScrollReveal>
          <div className="how-it-works__header">
            <span className="how-it-works__eyebrow">How It Works</span>
            <h2 className="how-it-works__title">Three steps to your next appointment</h2>
            <p className="how-it-works__subtitle">Faster than making a call.</p>
          </div>
        </ScrollReveal>

        <div className="how-it-works__steps">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <ScrollReveal key={step.title} delay={index * 0.15}>
                <div className="how-it-works__step">
                  <span className="how-it-works__number" aria-hidden="true">
                    <Icon size={26} strokeWidth={2} className="how-it-works__number-icon" />
                  </span>
                  <h3 className="how-it-works__step-title">{step.title}</h3>
                  <p className="how-it-works__step-description">{step.description}</p>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default HowItWorks;