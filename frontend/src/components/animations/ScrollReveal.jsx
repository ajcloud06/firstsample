import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion.js';

/**
 * ScrollReveal — animates children in once they enter the viewport.
 *
 * @param {number} delay - seconds to wait after entering view
 * @param {number} distance - pixels to translate from
 */
function ScrollReveal({ children, delay = 0, distance = 32, duration = 0.6, className }) {
  const prefersReducedMotion = usePrefersReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: distance }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

export default ScrollReveal;