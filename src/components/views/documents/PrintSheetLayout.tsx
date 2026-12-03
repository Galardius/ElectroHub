import { ReactNode } from 'react';
import { FormIconId } from '../../../types/electrohub';
import { EquipmentFormIcon } from '../../icons/EquipmentFormIcons';

export interface PrintSheetLayoutProps {
  title: string;
  frequencySubtitle: string;
  iconId: FormIconId;
  density?: 'normal' | 'compact' | 'tight';
  testId?: string;
  bannerNote?: string;
  children: ReactNode;
  footer?: ReactNode;
}

export function FormInstitutionalBrand() {
  return (
    <div className="mb-2 space-y-0.5 text-right">
      <div className="inline-flex items-baseline gap-0.5 text-xs font-black tracking-tight">
        <span className="text-[var(--print-ink)]">אלקטרו־</span>
        <span style={{ color: 'var(--accent, #ff5a00)' }}>מכניקה</span>
      </div>
      <div className="text-[11px] font-medium text-[var(--print-ink-muted)]">
        היחידה לשירותים טכניים | בית החולים ברזילי
      </div>
    </div>
  );
}

export function PrintSheetLayout({
  title,
  frequencySubtitle,
  iconId,
  density = 'normal',
  testId,
  bannerNote,
  children,
  footer,
}: PrintSheetLayoutProps) {
  const isTight = density === 'tight';
  const isCompact = density === 'compact';

  const sheetPadClass = isTight
    ? 'p-6 print-density-tight'
    : isCompact
      ? 'p-7 print-density-compact'
      : 'p-8';

  return (
    <article
      data-testid={testId}
      className={`print-sheet w-full max-w-[210mm] rounded-2xl border border-[var(--print-border)] bg-white text-[var(--print-ink)] shadow-[0_8px_28px_-10px_rgba(0,0,0,0.09)] ${sheetPadClass}`}
    >
      <header
        className={`flex items-center justify-between gap-4 border-b border-[var(--print-border)] ${
          isTight ? 'mb-3 pb-3' : isCompact ? 'mb-4 pb-3.5' : 'mb-5 pb-4'
        }`}
      >
        <div className="min-w-0 flex-1 text-right">
          <FormInstitutionalBrand />
          <h2 className="text-[22px] font-black leading-tight text-[var(--print-ink)]">
            {title}
          </h2>
          <div className="mt-1 text-sm font-bold" style={{ color: 'var(--accent, #ff5a00)' }}>
            תדירות: {frequencySubtitle}
          </div>
        </div>

        <div className="flex h-24 w-32 shrink-0 items-center justify-center">
          <EquipmentFormIcon iconId={iconId} className="h-24 w-32" />
        </div>
      </header>

      {bannerNote && (
        <div
          className={`rounded-xl border border-[var(--print-border)] bg-[var(--print-surface)] px-4 py-2 text-center text-xs font-bold text-[var(--print-ink)] ${
            isTight ? 'mb-2.5' : 'mb-4'
          }`}
        >
          {bannerNote}
        </div>
      )}

      {children}

      {footer}
    </article>
  );
}
