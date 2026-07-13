import { useEffect } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { cn } from '@/utils/cn.js';
import '@/styles/ui/toast.css';

/**
 * Toast — minimal self-dismissing confirmation banner, fixed to the bottom
 * of the viewport. No provider/queue — a page owns one at a time via its
 * own state, which is all this app currently needs.
 *
 * @param {string} message
 * @param {'success'|'neutral'} variant
 * @param {() => void} onClose
 * @param {number} duration - ms before auto-dismiss, 0 disables
 */
function Toast({ message, variant = 'success', onClose, duration = 5000 }) {
  useEffect(() => {
    if (!duration) return;
    const timer = setTimeout(onClose, duration);
    return () => clearTimeout(timer);
  }, [duration, onClose]);

  return (
    <div className={cn('toast', `toast--${variant}`)} role="status">
      {variant === 'success' && <CheckCircle2 size={18} aria-hidden="true" />}
      <span className="toast__message">{message}</span>
      <button type="button" className="toast__close" onClick={onClose} aria-label="Dismiss">
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

export default Toast;
