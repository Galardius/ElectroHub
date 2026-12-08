import { useEffect } from 'react';
import { IconX } from './MobileIcons.jsx';

/**
 * One UI / WhatsApp style Bottom Sheet modal for mobile field interactions.
 */
export default function BottomSheet({ open, onClose, title, subtitle, children, footer }) {
  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="eh-mob-sheet-backdrop no-print"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'חלונית'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="eh-mob-sheet">
        <div className="eh-mob-sheet-handle" aria-hidden="true" />
        <div className="eh-mob-sheet-header">
          <div className="min-w-0 flex-1">
            {title && (
              <h2 className="font-title text-headline-md text-light-on-surface dark:text-dark-on-surface truncate">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="סגור"
            className="eh-mob-icon-btn shrink-0"
          >
            <IconX className="w-5 h-5" />
          </button>
        </div>

        <div className="eh-divider" />

        <div className="eh-mob-sheet-body">{children}</div>

        {footer && (
          <>
            <div className="eh-divider" />
            <div className="eh-mob-sheet-footer">{footer}</div>
          </>
        )}
      </div>
    </div>
  );
}
