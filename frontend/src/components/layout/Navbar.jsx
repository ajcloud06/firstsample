import { useState } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/utils/cn.js';
import { useScrollPosition } from '@/hooks/useScrollPosition.js';
import ThemeToggle from '@/components/ui/ThemeToggle.jsx';
import MobileMenu from '@/components/layout/MobileMenu.jsx';
import '@/styles/sections/navbar.css';

const NAV_LINKS = [
  { label: 'Home', href: '#home' },
  { label: 'Services', href: '#services' },
  { label: 'How it Works', href: '#how-it-works' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'About', href: '#about' },
  { label: 'Contact', href: '#contact' },
];

/**
 * Navbar — sticky site header.
 *
 * Transparent on initial load, transitions to a blurred glass background
 * once the user scrolls past 20px (see useScrollPosition). Desktop shows
 * inline links; below 1024px, a hamburger opens the full-screen MobileMenu.
 */
function Navbar() {
  const isScrolled = useScrollPosition(20);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <>
      <header className={cn('navbar', isScrolled && 'navbar--scrolled')}>
        <div className="navbar__inner">
          <a href="#home" className="navbar__logo" aria-label="BookSlot home">
            <span className="navbar__logo-mark" aria-hidden="true">B</span>
            BookSlot
          </a>

          <nav className="navbar__links" aria-label="Main navigation">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} className="navbar__link">
                {link.label}
              </a>
            ))}
          </nav>

          <div className="navbar__actions">
            <ThemeToggle />

            <Link to="/client/barbers" className="btn btn-primary btn-sm hidden lg:inline-flex">
              Book Now
            </Link>

            <button
              className={cn('hamburger', isMobileMenuOpen && 'hamburger--open')}
              onClick={() => setIsMobileMenuOpen((open) => !open)}
              aria-label={isMobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isMobileMenuOpen}
              aria-controls="mobile-menu"
            >
              <span className="hamburger__line" />
              <span className="hamburger__line" />
              <span className="hamburger__line" />
            </button>
          </div>
        </div>
      </header>

      <MobileMenu
        isOpen={isMobileMenuOpen}
        onClose={() => setIsMobileMenuOpen(false)}
        links={NAV_LINKS}
      />
    </>
  );
}

export default Navbar;
