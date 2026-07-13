import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import '@/styles/sections/mobile-menu.css';

const overlayVariants = {
  hidden: { opacity: 0, x: '100%' },
  visible: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: '100%' },
};

const linkListVariants = {
  visible: { transition: { staggerChildren: 0.06, delayChildren: 0.15 } },
};

const linkVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
};

/**
 * MobileMenu — full-screen nav overlay for viewports below the desktop
 * breakpoint (see navbar.css: .navbar__links hidden until 1024px).
 *
 * @param {boolean} isOpen
 * @param {() => void} onClose - called when a link or the close button is clicked
 * @param {{label: string, href: string}[]} links
 */
function MobileMenu({ isOpen, onClose, links }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="mobile-menu"
          variants={overlayVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
        >
          <div className="mobile-menu__header" />

          <motion.nav
            className="mobile-menu__links"
            variants={linkListVariants}
            initial="hidden"
            animate="visible"
          >
            {links.map((link) => (
              <motion.a
                key={link.href}
                href={link.href}
                className="mobile-menu__link"
                variants={linkVariants}
                onClick={onClose}
              >
                {link.label}
              </motion.a>
            ))}
          </motion.nav>

          <div className="mobile-menu__footer">
            <Link to="/client/barbers" className="btn btn-primary btn-lg" onClick={onClose}>
              Book Now
            </Link>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default MobileMenu;