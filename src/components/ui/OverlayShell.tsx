import { X } from 'lucide-react';
import { ReactNode, useEffect } from 'react';
import { IconButton } from './Button';

export interface ModalShellProps {
  open: boolean;
  onClose: () => void;
  ariaLabel: string;
  title?: string;
  subtitle?: ReactNode;
  icon?: ReactNode;
  closeLabel?: string;
  maxWidthClass?: string;
  alignTop?: boolean;
  headerExtra?: ReactNode;
  children: ReactNode;
}

export function ModalShell({
  open,
  onClose,
  ariaLabel,
  title,
  subtitle,
  icon,
  closeLabel = 'סגור חלון',
  maxWidthClass = 'max-w-lg',
  alignTop = false,
  headerExtra,
  children,
}: ModalShellProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      className={`no-print animate-backdrop-in fixed inset-0 z-50 flex justify-center bg-black/60 backdrop-blur-sm ${
        alignTop ? 'items-start px-4 pt-20' : 'items-center p-3 sm:p-6'
      }`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`glass-panel animate-modal-in flex max-h-[90vh] w-full flex-col overflow-hidden shadow-2xl ${maxWidthClass}`}
      >
        {(title || headerExtra) && (
          <div className="flex items-center justify-between gap-3 border-b border-theme px-4 py-3.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              {icon}
              <div className="min-w-0">
                {subtitle && <div className="text-xs font-medium txt-muted">{subtitle}</div>}
                {title && (
                  <h2 className="truncate text-base font-bold txt-primary sm:text-lg">{title}</h2>
                )}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {headerExtra}
              <IconButton onClick={onClose} aria-label={closeLabel}>
                <X className="h-4 w-4" />
              </IconButton>
            </div>
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

export interface DrawerShellProps {
  open: boolean;
  onClose: () => void;
  ariaLabel: string;
  title: string;
  closeLabel?: string;
  maxWidthClass?: string;
  children: ReactNode;
}

export function DrawerShell({
  open,
  onClose,
  ariaLabel,
  title,
  closeLabel = 'סגור',
  maxWidthClass = 'max-w-2xl',
  children,
}: DrawerShellProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      className="no-print animate-backdrop-in fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`glass-panel animate-drawer-in flex h-full w-full flex-col rounded-none border-y-0 border-l-0 shadow-2xl ${maxWidthClass}`}
      >
        <div className="flex items-center justify-between gap-3 border-b border-theme px-5 py-4">
          <h2 className="text-base font-bold txt-primary">{title}</h2>
          <IconButton onClick={onClose} aria-label={closeLabel}>
            <X className="h-4 w-4" />
          </IconButton>
        </div>
        {children}
      </div>
    </div>
  );
}
