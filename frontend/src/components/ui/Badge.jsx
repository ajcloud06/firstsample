import { cn } from '@/utils/cn.js';
import '@/styles/ui/badge.css';

/**
 * Badge — small status pill, e.g. appointment status.
 *
 * @param {'neutral'|'primary'|'success'|'warning'|'danger'} variant
 */
function Badge({ variant = 'neutral', className, children, ...props }) {
  return (
    <span className={cn('badge', `badge-${variant}`, className)} {...props}>
      {children}
    </span>
  );
}

export default Badge;
