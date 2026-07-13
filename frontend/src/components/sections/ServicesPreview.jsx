import { Scissors, Sparkles, Wand2, Users, Droplets, Flower2 } from 'lucide-react';
import Card from '@/components/ui/Card.jsx';
import ScrollReveal from '@/components/animations/ScrollReveal.jsx';
import '@/styles/sections/services-preview.css';

const SERVICES = [
  { icon: Scissors, label: 'Barbershop' },
  { icon: Sparkles, label: 'Beauty Salon' },
  { icon: Wand2, label: 'Hair Styling' },
  { icon: Users, label: 'Beard Care' },
  { icon: Droplets, label: 'Spa' },
  { icon: Flower2, label: 'Facial' },
];

function ServicesPreview() {
  return (
    <section id="services" className="services-preview" aria-label="Service categories">
      <div className="services-preview__inner">
        <ScrollReveal>
          <div className="services-preview__header">
            <span className="services-preview__eyebrow">Browse by Category</span>
            <h2 className="services-preview__title">Find the right service, fast</h2>
            <p className="services-preview__subtitle">From a quick trim to a full spa day.</p>
          </div>
        </ScrollReveal>

        <div className="services-preview__grid">
          {SERVICES.map((service, index) => {
            const Icon = service.icon;
            return (
              <ScrollReveal key={service.label} delay={index * 0.06}>
                <Card interactive className="service-card">
                  <span className="service-card__icon" aria-hidden="true">
                    <Icon size={22} strokeWidth={2} />
                  </span>
                  <span className="service-card__label">{service.label}</span>
                </Card>
              </ScrollReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default ServicesPreview;