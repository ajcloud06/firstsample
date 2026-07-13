import { Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import '@/styles/sections/footer.css';

const LINK_COLUMNS = [
  {
    heading: 'Explore',
    links: [
      { label: 'Home', href: '#home' },
      { label: 'Services', href: '#services' },
      { label: 'How It Works', href: '#how-it-works' },
      { label: 'Testimonials', href: '#testimonials' },
    ],
  },
  {
    heading: 'For Clients',
    links: [
      { label: 'Find a Barber', to: '/client/barbers' },
      { label: 'Client Login', to: '/client/login' },
      { label: 'Create Account', to: '/client/register' },
    ],
  },
  {
    heading: 'For Business',
    links: [
      { label: 'Partner Login', to: '/login' },
      { label: 'List Your Shop', to: '/register' },
    ],
  },
];

function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="footer" aria-label="Site footer">
      <div className="footer__inner">
        <div className="footer__top">
          <div className="footer__brand">
            <a href="#home" className="footer__logo" aria-label="BookSlot home">
              <span className="footer__logo-mark" aria-hidden="true">B</span>
              BookSlot
            </a>
            <p className="footer__tagline">
              Find trusted barbershops and salons near you, check real-time availability, and
              book instantly.
            </p>
            <a href="mailto:support@bookslot.app" className="footer__contact">
              <Mail size={16} aria-hidden="true" />
              support@bookslot.app
            </a>
          </div>

          <nav className="footer__links" aria-label="Footer navigation">
            {LINK_COLUMNS.map((column) => (
              <div key={column.heading} className="footer__column">
                <span className="footer__column-heading">{column.heading}</span>
                <ul className="footer__column-list">
                  {column.links.map((link) => (
                    <li key={link.label}>
                      {link.to ? (
                        <Link to={link.to} className="footer__link">
                          {link.label}
                        </Link>
                      ) : (
                        <a href={link.href} className="footer__link">
                          {link.label}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div className="footer__bottom">
          <p className="footer__copyright">&copy; {year} BookSlot. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
