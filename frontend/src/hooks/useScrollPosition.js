import { useState, useEffect } from 'react';

/**
 * useScrollPosition — returns whether the page has scrolled past a threshold.
 *
 * Used by Navbar to toggle from a transparent background to a blurred glass
 * background. Scroll listener is passive (doesn't block the main thread)
 * and uses a simple boolean threshold rather than tracking exact pixel
 * values, since that's all the Navbar visually needs.
 *
 * @param {number} threshold - pixels scrolled before "scrolled" becomes true
 * @returns {boolean}
 */
export function useScrollPosition(threshold = 20) {
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > threshold);
    };

    // Check immediately in case the page loads already scrolled (e.g. anchor link)
    handleScroll();

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [threshold]);

  return isScrolled;
}