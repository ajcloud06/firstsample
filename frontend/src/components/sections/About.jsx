import { Target, Users, ShieldCheck } from 'lucide-react';
import ScrollReveal from '@/components/animations/ScrollReveal.jsx';
import '@/styles/sections/about.css';

const PILLARS = [
  {
    icon: Target,
    title: 'Our Mission',
    description:
      'Eliminate phone-tag booking and give every shop — not just the big chains — the tools to run a modern, full calendar.',
  },
  {
    icon: Users,
    title: 'Built With Barbers',
    description:
      'Every feature ships after real conversations with the shop owners and clients who use it daily.',
  },
  {
    icon: ShieldCheck,
    title: 'Trust & Reliability',
    description:
      'Secure accounts, real-time syncing, and a platform shops can depend on for their day-to-day bookings.',
  },
];

/**
 * About — brand/company story. No image assets exist and Hero already owns
 * the page's big-number stat strip, so this stays prose + icon-pillar driven
 * rather than a second stats block.
 */
function About() {
  return (
    <section id="about" className="about" aria-label="About BookSlot">
      <div className="about__inner">
        <ScrollReveal>
          <div className="about__header">
            <span className="about__eyebrow">Our Story</span>
            <h2 className="about__title">Built to end phone-tag booking</h2>
            <p className="about__subtitle">A platform for shops that never want to miss a chair.</p>
          </div>
        </ScrollReveal>

        <ScrollReveal delay={0.1}>
          <div className="about__prose">
            <p>
              BookSlot started with a simple frustration: a barbershop owner juggling a pair of
              clippers in one hand and a ringing phone in the other, trying to find an open slot
              for a walk-in while three other calls went to voicemail. We set out to fix that — a
              booking platform built specifically for barbershops and salons, not a generic
              scheduling tool bolted on as an afterthought.
            </p>
            <p>
              Today BookSlot gives shop owners a real-time dashboard for their chairs, services,
              and schedule, while clients get a directory where they can find a barber nearby and
              book in seconds — no calls, no hold music, no guesswork. We're still small, still
              shaped by conversations with the shops that use us every day, and still focused on
              one thing: making booking a haircut as easy as it should have always been.
            </p>
          </div>
        </ScrollReveal>

        <div className="about__pillars">
          {PILLARS.map((pillar, index) => {
            const Icon = pillar.icon;
            return (
              <ScrollReveal key={pillar.title} delay={0.15 + index * 0.1}>
                <div className="about__pillar">
                  <span className="about__pillar-icon" aria-hidden="true">
                    <Icon size={24} strokeWidth={2} />
                  </span>
                  <h3 className="about__pillar-title">{pillar.title}</h3>
                  <p className="about__pillar-description">{pillar.description}</p>
                </div>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default About;
