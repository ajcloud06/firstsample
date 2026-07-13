import { forwardRef } from 'react';
import { cn } from '@/utils/cn.js';
import '@/styles/ui/button.css';

/**
 * Button — the single reusable button primitive for the whole app.
 *
 * Every clickable action (Book Now, Become a Partner, nav CTA, form submits
 * on later pages) should use this component rather than a raw <button>, so
 * visual changes only ever need to happen in button.css / here.
 *
 * @param {'primary'|'secondary'|'ghost'} variant
 * @param {'sm'|'md'|'lg'} size
 * @param {boolean} asChild - if true, renders children directly (for wrapping <a> via Link)
 */
const Button = forwardRef(function Button(
  { variant = 'primary', size = 'md', className, children, ...props },
  ref
) {
  return (
    <button
      ref={ref}
      className={cn('btn', `btn-${variant}`, `btn-${size}`, className)}
      {...props}
    >
      {children}
    </button>
  );
});

export default Button;