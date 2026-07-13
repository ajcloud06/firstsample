import { useState, useEffect } from 'react';

/**
 * usePrefersReducedMotion — reads the `prefers-reduced-motion` media query.
 *
 * Every animation wrapper (FadeIn, SlideUp, ScrollReveal, AnimatedCounter,
 * FloatingBackground) checks this before applying motion, so users with
 * vestibular disorders or motion sensitivity get a static, still-usable
 * page instead of forced animation. This is a JS-level companion to the
 * CSS-level fallback already in base.css.
 *
 * @returns {boolean}
 */
export function usePrefersReducedMotion() {
  const [prefersReduced, setPrefersReduced] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event) => setPrefersReduced(event.matches);

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return prefersReduced;
}