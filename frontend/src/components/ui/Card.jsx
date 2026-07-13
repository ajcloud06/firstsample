import { cn } from '@/utils/cn.js';
import '@/styles/ui/card.css';

/**
 * Card — shared surface component for content blocks across the landing page.
 *
 * @param {boolean} interactive - adds hover lift/glow (Features, Services Preview)
 * @param {boolean} glass - glassmorphism variant for cards over animated backgrounds
 */
function Card({ interactive = false, glass = false, className, children, ...props }) {
  return (
    <div
      className={cn(
        'card',
        interactive ? 'card-interactive' : 'card-static',
        glass && 'card-glass',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export default Card;