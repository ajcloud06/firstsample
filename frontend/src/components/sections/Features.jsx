import { CalendarCheck, Zap, ShieldCheck, BellRing, BarChart3, Users } from 'lucide-react';
import Card from '@/components/ui/Card.jsx';
import ScrollReveal from '@/components/animations/ScrollReveal.jsx';
import '@/styles/sections/features.css';

const FEATURES = [
  {
    icon: CalendarCheck,
    title: 'Easy Booking',
    description:
      'Book an appointment in under a minute — pick a service, a time, and you\'re confirmed. No back-and-forth calls.',
  },
  {
    icon: Zap,
    title: 'Real-Time Availability',
    description:
      'See exactly which slots are open right now, synced live with each barber\'s schedule so you never book something unavailable.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure Platform',
    description:
      'Your data and payments are protected with industry-standard encryption and secure authentication at every step.',
  },
  {
    icon: CalendarCheck,
    title: 'Instant Confirmation',
    description:
      'Get immediate confirmation the moment you book — plus reminders so you never miss an appointment.',
  },
  {
    icon: BarChart3,
    title: 'Business Management',
    description:
      'Shops get a full dashboard for schedules, services, and revenue — everything needed to run day-to-day operations.',
  },
  {
    icon: BellRing,
    title: 'Customer Reminders',
    description:
      'Automatic reminders reduce no-shows and keep both clients and barbers on the same page, every time.',
  },
];

/**
 * Features — grid of benefit cards explaining why the platform is worth using.
 * Each card reveals on scroll with a slight stagger for a polished feel.
 */
function Features() {
  return (
    <section id="features" className="features" aria-label="Platform features">
      <div className="features__inner">
        <ScrollReveal>
          <div className="features__header">
            <span className="features__eyebrow">Why BookSlot</span>
            <h2 className="features__title">Everything you need, nothing you don't</h2>
            <p className="features__subtitle">Fast to book. Easy to trust.</p>
          </div>
        </ScrollReveal>

        <div className="features__grid">
          {FEATURES.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <ScrollReveal key={feature.title} delay={index * 0.08}>
                <Card interactive className="features__card">
                  <div className="features__icon" aria-hidden="true">
                    <Icon size={24} strokeWidth={2} />
                  </div>
                  <h3 className="features__card-title">{feature.title}</h3>
                  <p className="features__card-description">{feature.description}</p>
                </Card>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default Features;
