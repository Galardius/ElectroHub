import { Fragment } from 'react';
import { MaintenanceFrequency, ScheduleOccurrence } from '../../../types/electrohub';

export type ViewSpan = 'month' | 'quarter' | 'year';

export interface ExpandedRowState {
  system: string;
  items: ScheduleOccurrence[];
  focusKey?: string;
}

export interface QuickAddTarget {
  system: string;
  month: number;
  weekOfMonth: 1 | 2 | 3 | 4;
}

export const HEBREW_MONTHS_SHORT: readonly string[] = [
  'ינו׳',
  'פבר׳',
  'מרץ',
  'אפר׳',
  'מאי',
  'יונ׳',
  'יול׳',
  'אוג׳',
  'ספט׳',
  'אוק׳',
  'נוב׳',
  'דצמ׳',
];

export const QUARTER_META: Record<1 | 2 | 3 | 4, { title: string }> = {
  1: { title: 'רבעון ראשון' },
  2: { title: 'רבעון שני' },
  3: { title: 'רבעון שלישי' },
  4: { title: 'רבעון רביעי' },
};

export const WEEK_META: Record<1 | 2 | 3 | 4, { label: string; short: string }> = {
  1: { label: 'שבוע 1', short: 'ש1' },
  2: { label: 'שבוע 2', short: 'ש2' },
  3: { label: 'שבוע 3', short: 'ש3' },
  4: { label: 'שבוע 4', short: 'ש4' },
};

export const FREQUENCIES: MaintenanceFrequency[] = [
  'monthly',
  'quarterly',
  'annual',
  'external',
];

export const WEEKS: (1 | 2 | 3 | 4)[] = [1, 2, 3, 4];

/** Renders Hebrew text in the active UI font while styling Latin tokens & numbers in mono-num */
export function renderMixedText(text: string) {
  const parts = text.split(/([A-Za-z0-9]+(?:[-/.][A-Za-z0-9]+)*)/g);
  return parts.map((part, idx) =>
    /^[A-Za-z0-9]/.test(part) ? (
      <span key={idx} className="mono-num inline-block">
        {part}
      </span>
    ) : (
      <Fragment key={idx}>{part}</Fragment>
    )
  );
}

/** Returns specific treatment label if it adds detail beyond the generic frequency label */
export function getSpecificTitle(occ: ScheduleOccurrence): string | null {
  const t = occ.title.trim();
  if (
    t === 'טיפול חודשי' ||
    t === 'טיפול תלת־חודשי' ||
    t === 'טיפול תלת-חודשי' ||
    t === 'טיפול שנתי'
  ) {
    return null;
  }
  return t;
}
