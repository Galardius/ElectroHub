import { Lock } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { verifyPin } from '../utils/storage';
import { Button, FormField, ModalShell } from './ui';

interface PinModalProps {
  open: boolean;
  currentPin: string;
  onUnlock: () => void;
  onClose: () => void;
}

export function PinModal({ open, currentPin, onUnlock, onClose }: PinModalProps) {
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const focusTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (open) {
      setPinInput('');
      setError(null);
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
      }
      focusTimerRef.current = window.setTimeout(() => {
        inputRef.current?.focus();
        focusTimerRef.current = null;
      }, 20);
    }
    return () => {
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
        focusTimerRef.current = null;
      }
    };
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinInput.trim()) {
      setError('יש להזין קוד PIN.');
      return;
    }
    if (verifyPin(pinInput, currentPin)) {
      setError(null);
      onUnlock();
    } else {
      setError('קוד PIN שגוי. נסה שוב.');
      setPinInput('');
      inputRef.current?.focus();
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      ariaLabel="אימות גישה להגדרות"
      title="גישה להגדרות מערכת"
      icon={<Lock className="h-5 w-5 txt-accent" />}
      closeLabel="סגור חלון PIN"
      maxWidthClass="max-w-sm"
    >
      <div className="p-5 sm:p-6">
        <p className="mb-4 text-xs txt-secondary">
          הזן קוד PIN לפתיחת פאנל ההגדרות ועריכה ידנית נקודתית.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField label="קוד PIN" htmlFor="pin-code-input">
            <input
              ref={inputRef}
              id="pin-code-input"
              type="password"
              dir="rtl"
              inputMode="numeric"
              autoComplete="off"
              maxLength={4}
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                if (error) setError(null);
              }}
              placeholder="••••"
              className="btn-surface h-12 w-full px-4 text-center text-xl font-bold tracking-[0.4em] focus:outline-none"
              style={{ direction: 'rtl', unicodeBidi: 'plaintext', textAlign: 'center' }}
            />
          </FormField>

          {error && (
            <div role="alert" className="text-xs font-bold text-red-600 dark:text-red-400">
              {error}
            </div>
          )}

          <div className="flex items-center gap-2">
            <Button variant="primary" type="submit" className="flex-1 py-2.5 text-sm">
              פתח הגדרות
            </Button>
            <Button variant="surface" onClick={onClose} className="px-4 py-2.5 text-sm">
              ביטול
            </Button>
          </div>
        </form>
      </div>
    </ModalShell>
  );
}
