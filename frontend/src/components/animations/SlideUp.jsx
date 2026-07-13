import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion.js';

/**
 * SlideUp — fades content in while translating it upward slightly.
 *
 * @param {number} delay - seconds to wait before starting
 * @param {number} distance - pixels to translate from (default 24px)
 */
function SlideUp({ children, delay = 0, distance = 24, duration = 0.6, className }) {
  const prefersReducedMotion = usePrefersReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: distance }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

export default SlideUp;