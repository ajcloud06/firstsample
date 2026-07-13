import { motion } from 'framer-motion';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion.js';

/**
 * FadeIn — wraps children in a simple opacity fade on mount.
 *
 * @param {number} delay - seconds to wait before starting the animation
 * @param {number} duration - animation duration in seconds
 */
function FadeIn({ children, delay = 0, duration = 0.6, className }) {
  const prefersReducedMotion = usePrefersReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

export default FadeIn;