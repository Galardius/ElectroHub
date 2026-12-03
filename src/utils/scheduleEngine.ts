import {
  MaintenanceFrequency,
  MaintenanceRule,
  ScheduleOccurrence,
} from '../types/electrohub';

export const HEBREW_MONTHS: readonly string[] = [
  'ינואר',
  'פברואר',
  'מרץ',
  'אפריל',
  'מאי',
  'יוני',
  'יולי',
  'אוגוסט',
  'ספטמבר',
  'אוקטובר',
  'נובמבר',
  'דצמבר',
];

export function getQuarterForMonth(month: number): 1 | 2 | 3 | 4 {
  if (month <= 3) return 1;
  if (month <= 6) return 2;
  if (month <= 9) return 3;
  return 4;
}

export function getMonthsForQuarter(quarter: 1 | 2 | 3 | 4): [number, number, number] {
  const start = (quarter - 1) * 3 + 1;
  return [start, start + 1, start + 2];
}

/**
 * Generates recurring maintenance occurrences automatically for any target year
 * (and optional quarter / frequency filter). Runs forward indefinitely without
 * requiring manual yearly re-entry.
 */
export function projectSchedule(
  rules: MaintenanceRule[],
  options: {
    year: number;
    quarter?: 1 | 2 | 3 | 4 | 'all';
    frequency?: MaintenanceFrequency | 'all';
  }
): ScheduleOccurrence[] {
  const { year, quarter = 'all', frequency = 'all' } = options;
  const targetMonths =
    quarter === 'all'
      ? [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
      : getMonthsForQuarter(quarter);

  const occurrences: ScheduleOccurrence[] = [];

  for (const rule of rules) {
    if (frequency !== 'all' && rule.frequency !== frequency) {
      continue;
    }

    for (const month of targetMonths) {
      if (!rule.months.includes(month)) {
        continue;
      }

      occurrences.push({
        occurrenceKey: `${rule.id}-${year}-${String(month).padStart(2, '0')}`,
        ruleId: rule.id,
        code: rule.code,
        title: rule.title,
        system: rule.system,
        department: rule.department,
        frequency: rule.frequency,
        year,
        quarter: getQuarterForMonth(month),
        month,
        weekOfMonth: rule.weekOfMonth,
        responsible: rule.responsible,
        notes: rule.notes,
      });
    }
  }

  return occurrences.sort((a, b) => {
    if (a.month !== b.month) return a.month - b.month;
    if (a.weekOfMonth !== b.weekOfMonth) return a.weekOfMonth - b.weekOfMonth;
    return a.code.localeCompare(b.code);
  });
}

export function stepPeriod(
  year: number,
  quarter: 1 | 2 | 3 | 4,
  deltaQuarters: number
): { year: number; quarter: 1 | 2 | 3 | 4 } {
  const totalIndex = year * 4 + (quarter - 1) + deltaQuarters;
  const nextYear = Math.floor(totalIndex / 4);
  const nextQuarter = (((totalIndex % 4) + 4) % 4) + 1;
  return { year: nextYear, quarter: nextQuarter as 1 | 2 | 3 | 4 };
}

export function countByFrequency(
  occurrences: ScheduleOccurrence[]
): Record<MaintenanceFrequency, number> {
  const counts: Record<MaintenanceFrequency, number> = {
    monthly: 0,
    quarterly: 0,
    annual: 0,
    external: 0,
  };
  for (const item of occurrences) {
    counts[item.frequency] += 1;
  }
  return counts;
}

export function getMonthScheduleSummary(
  rules: MaintenanceRule[],
  completedOccurrences: Record<string, string>,
  year: number,
  month: number
): {
  occurrences: ScheduleOccurrence[];
  total: number;
  completed: number;
  remaining: number;
} {
  const occurrences = projectSchedule(rules, {
    year,
    quarter: getQuarterForMonth(month),
    frequency: 'all',
  }).filter((occ) => occ.month === month);

  const completed = occurrences.filter((occ) => Boolean(completedOccurrences[occ.occurrenceKey])).length;
  const total = occurrences.length;

  return {
    occurrences,
    total,
    completed,
    remaining: Math.max(0, total - completed),
  };
}
