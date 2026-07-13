import { Star, Quote } from 'lucide-react';
import Card from '@/components/ui/Card.jsx';
import ScrollReveal from '@/components/animations/ScrollReveal.jsx';
import '@/styles/sections/testimonials.css';

const TESTIMONIALS = [
  {
    initials: 'JD',
    name: 'Jordan Diaz',
    role: 'Regular at Fade Kings',
    quote:
      "I used to call three shops just to find an open slot. Now I check my phone, pick a time, and I'm done in under a minute.",
    rating: 5,
  },
  {
    initials: 'MK',
    name: 'Maya Khan',
    role: 'Client at Glow Studio',
    quote:
      'The reminders alone are worth it — I have not missed an appointment since I switched to booking through BookSlot.',
    rating: 5,
  },
  {
    initials: 'AS',
    name: 'Amir Sato',
    role: 'Owner, Sato Barber Co.',
    quote:
      'Our no-show rate dropped and our chair time went up. The dashboard makes it easy to see the whole week at a glance.',
    rating: 5,
  },
];

/**
 * Testimonials — social proof grid. Cards are static (no hover lift) so the
 * quotes read comfortably rather than shifting under the cursor.
 */
function Testimonials() {
  return (
    <section id="testimonials" className="testimonials" aria-label="Customer testimonials">
      <div className="testimonials__inner">
        <ScrollReveal>
          <div className="testimonials__header">
            <span className="testimonials__eyebrow">Testimonials</span>
            <h2 className="testimonials__title">Loved by clients and shops alike</h2>
            <p className="testimonials__subtitle">Real people, real bookings.</p>
          </div>
        </ScrollReveal>

        <div className="testimonials__grid">
          {TESTIMONIALS.map((testimonial, index) => (
            <ScrollReveal key={testimonial.name} delay={index * 0.1}>
              <Card className="testimonial-card">
                <Quote size={28} className="testimonial-card__quote-icon" aria-hidden="true" />
                <div className="testimonial-card__rating" aria-hidden="true">
                  {Array.from({ length: testimonial.rating }).map((_, i) => (
                    <Star key={i} size={14} fill="currentColor" strokeWidth={0} />
                  ))}
                </div>
                <p className="testimonial-card__quote">&ldquo;{testimonial.quote}&rdquo;</p>
                <div className="testimonial-card__author">
                  <span className="testimonial-card__avatar" aria-hidden="true">
                    {testimonial.initials}
                  </span>
                  <div>
                    <p className="testimonial-card__name">{testimonial.name}</p>
                    <p className="testimonial-card__role">{testimonial.role}</p>
                  </div>
                </div>
              </Card>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Testimonials;
