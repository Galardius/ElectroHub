import { useEffect, useMemo, useRef, useState } from 'react';
import { EQUIPMENT_SCHEDULE_ORDER } from '../../data/maintenance';
import {
  MaintenanceFrequency,
  MaintenanceRule,
  ScheduleOccurrence,
} from '../../types/electrohub';
import {
  HEBREW_MONTHS,
  getMonthsForQuarter,
  getQuarterForMonth,
  projectSchedule,
} from '../../utils/scheduleEngine';

interface ScheduleViewProps {
  rules: MaintenanceRule[];
  highlightedId?: string | null;
}

const QUARTERS: { id: 1 | 2 | 3 | 4; label: string }[] = [
  { id: 1, label: 'ינואר - מרץ' },
  { id: 2, label: 'אפריל - יוני' },
  { id: 3, label: 'יולי - ספטמבר' },
  { id: 4, label: 'אוקטובר - דצמבר' },
];

const LEGEND_ITEMS: {
  type: MaintenanceFrequency;
  label: string;
  pillClass: string;
}[] = [
  {
    type: 'monthly',
    label: 'חודשי',
    pillClass:
      'bg-emerald-500/15 border-emerald-500/45 text-emerald-700 dark:text-emerald-400',
  },
  {
    type: 'quarterly',
    label: 'תלת-חודשי',
    pillClass:
      'bg-yellow-400/16 border-yellow-500/45 text-amber-700 dark:text-yellow-300',
  },
  {
    type: 'annual',
    label: 'שנתי',
    pillClass:
      'bg-cyan-500/14 border-cyan-500/45 text-cyan-700 dark:text-cyan-300',
  },
  {
    type: 'external',
    label: 'חיצוני / אחר',
    pillClass:
      'bg-purple-500/15 border-purple-500/45 text-purple-700 dark:text-purple-300',
  },
];

const BADGE_STYLE_BY_FREQ: Record<MaintenanceFrequency, string> = {
  monthly:
    'bg-emerald-500/15 border-emerald-500/45 text-emerald-700 dark:text-emerald-400 hover:shadow-[0_0_16px_rgba(16,185,129,0.28)]',
  quarterly:
    'bg-yellow-400/16 border-yellow-500/45 text-amber-700 dark:text-yellow-300 hover:shadow-[0_0_16px_rgba(234,179,8,0.25)]',
  annual:
    'bg-cyan-500/14 border-cyan-500/45 text-cyan-700 dark:text-cyan-300 hover:shadow-[0_0_16px_rgba(6,182,212,0.25)]',
  external:
    'bg-purple-500/15 border-purple-500/45 text-purple-700 dark:text-purple-300 hover:shadow-[0_0_16px_rgba(168,85,247,0.28)]',
};

function formatBadgeLabel(occ: ScheduleOccurrence): string {
  if (occ.frequency === 'external') {
    return occ.title;
  }
  return `שבוע ${occ.weekOfMonth} | ${occ.title}`;
}

export function ScheduleView({ rules, highlightedId }: ScheduleViewProps) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const initialQuarter = getQuarterForMonth(now.getMonth() + 1);

  const [quarter, setQuarter] = useState<1 | 2 | 3 | 4>(initialQuarter);
  const [activeFilter, setActiveFilter] = useState<MaintenanceFrequency | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!highlightedId) return;
    setActiveFilter(null);
    const matchedRule = rules.find((r) => r.id === highlightedId);
    if (matchedRule && matchedRule.months.length > 0) {
      const currentQuarterMonths = getMonthsForQuarter(quarter);
      const inCurrentQuarter = matchedRule.months.some((m) =>
        currentQuarterMonths.includes(m)
      );
      if (!inCurrentQuarter) {
        setQuarter(getQuarterForMonth(matchedRule.months[0]));
      }
    }
    const timer = window.setTimeout(() => {
      const el = document.querySelector(`[data-rule-id="${highlightedId}"]`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 260);
    return () => window.clearTimeout(timer);
  }, [highlightedId, rules, quarter]);

  const quarterMonths = useMemo(() => getMonthsForQuarter(quarter), [quarter]);

  const quarterOccurrences = useMemo(
    () =>
      projectSchedule(rules, {
        year: currentYear,
        quarter,
        frequency: 'all',
      }),
    [rules, currentYear, quarter]
  );

  const equipmentSystems = useMemo(() => {
    const known = [...EQUIPMENT_SCHEDULE_ORDER];
    for (const rule of rules) {
      if (!known.includes(rule.system)) {
        known.push(rule.system);
      }
    }
    return known;
  }, [rules]);

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 2800);
  };

  const handleBadgeClick = (occ: ScheduleOccurrence) => {
    setSelectedKey(occ.occurrenceKey);
    const monthName = HEBREW_MONTHS[occ.month - 1] ?? '';
    const label = formatBadgeLabel(occ);
    const notesSuffix = occ.notes ? ` · ${occ.notes}` : '';
    showToast(`${occ.system} — ${monthName}: ${label}${notesSuffix}`);
  };

  return (
    <div className="space-y-5">
      {/* Top Title Header */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="flex items-center gap-3 text-2xl font-black tracking-tight txt-primary sm:text-3xl">
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 shrink-0 rounded-full bg-[var(--accent)] shadow-[0_0_12px_var(--accent)]"
          />
          תוכניות טיפולים ותחזוקה למערכות אלקטרו-מכניקה
        </h1>
      </header>

      {/* Electric Arc Divider */}
      <div
        aria-hidden="true"
        className="h-[2px] w-full rounded-full opacity-80"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, #00E5FF 25%, var(--accent) 55%, #FACC15 80%, transparent 100%)',
        }}
      />

      {/* Quarter Switcher + Legend Filter Bar */}
      <section
        aria-label="בחירת רבעון וסינון לפי סוג טיפול"
        className="glass-card flex flex-wrap items-center justify-between gap-3.5 px-4 py-3"
      >
        <div
          role="tablist"
          aria-label="בחירת רבעון"
          className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-theme bg-[var(--bg-inner)] p-1"
        >
          {QUARTERS.map((q) => {
            const isActive = quarter === q.id;
            return (
              <button
                key={q.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setQuarter(q.id)}
                className={`cursor-pointer whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-bold transition-all sm:text-sm ${
                  isActive
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-white shadow-[0_0_14px_rgba(var(--accent-rgb),0.35)]'
                    : 'border-transparent bg-transparent txt-secondary hover:bg-[rgba(var(--accent-rgb),0.08)] hover:txt-primary'
                }`}
              >
                {q.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {LEGEND_ITEMS.map((item, idx) => {
            const isActive = activeFilter === item.type;
            const isDimmed = activeFilter !== null && activeFilter !== item.type;
            return (
              <div key={item.type} className="inline-flex items-center gap-2">
                {idx > 0 && (
                  <span aria-hidden="true" className="select-none font-semibold txt-muted">
                    |
                  </span>
                )}
                <button
                  type="button"
                  onClick={() =>
                    setActiveFilter((prev) => (prev === item.type ? null : item.type))
                  }
                  aria-pressed={isActive}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold transition-all sm:text-sm ${
                    item.pillClass
                  } ${
                    isActive
                      ? 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--bg-secondary)]'
                      : ''
                  } ${isDimmed ? 'opacity-40' : 'hover:-translate-y-0.5'}`}
                >
                  {item.label}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Main Schedule Matrix Table */}
      <section className="glass-card overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[820px] table-fixed border-separate border-spacing-0 text-center">
            <thead>
              <tr>
                <th className="sticky top-0 z-10 w-[22%] border-b border-l border-theme bg-[var(--bg-glass-strong)] py-3.5 pr-5 pl-3 text-right text-sm font-bold txt-primary sm:text-base">
                  ציוד
                </th>
                {quarterMonths.map((m, idx) => (
                  <th
                    key={m}
                    className={`sticky top-0 z-10 border-b border-theme bg-[var(--bg-glass-strong)] px-3 py-3.5 text-sm font-bold txt-primary sm:text-base ${
                      idx < 2 ? 'border-l' : ''
                    }`}
                  >
                    {HEBREW_MONTHS[m - 1]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {equipmentSystems.map((systemName) => {
                const systemOccs = quarterOccurrences.filter(
                  (occ) => occ.system === systemName
                );
                const rowHasMatch =
                  !activeFilter ||
                  systemOccs.some((occ) => occ.frequency === activeFilter);
                const isKitchen = systemName === 'מטבח';

                return (
                  <tr
                    key={systemName}
                    className={`transition-opacity duration-200 even:bg-[var(--surface-zebra)] hover:bg-[rgba(var(--accent-rgb),0.06)] ${
                      rowHasMatch ? 'opacity-100' : 'opacity-30'
                    }`}
                  >
                    <td
                      className={`h-[52px] whitespace-nowrap border-b border-l border-theme py-2.5 pr-5 pl-3 text-right text-sm font-bold txt-primary ${
                        isKitchen ? 'bg-slate-400/15' : ''
                      }`}
                    >
                      {systemName}
                    </td>

                    {quarterMonths.map((m, idx) => {
                      const cellOccs = systemOccs.filter((occ) => occ.month === m);
                      return (
                        <td
                          key={m}
                          className={`h-[52px] border-b border-theme px-3 py-2.5 align-middle ${
                            idx < 2 ? 'border-l' : ''
                          }`}
                        >
                          {cellOccs.length > 0 && (
                            <div className="flex flex-col items-center justify-center gap-1.5">
                              {cellOccs.map((occ) => {
                                const isDimmed =
                                  activeFilter !== null &&
                                  occ.frequency !== activeFilter;
                                const isSelected =
                                  selectedKey === occ.occurrenceKey ||
                                  highlightedId === occ.ruleId;
                                const label = formatBadgeLabel(occ);

                                return (
                                  <button
                                    key={occ.occurrenceKey}
                                    type="button"
                                    data-rule-id={occ.ruleId}
                                    title={
                                      occ.notes
                                        ? `${label} — ${occ.notes}`
                                        : label
                                    }
                                    onClick={() => handleBadgeClick(occ)}
                                    className={`inline-flex min-h-[32px] w-[216px] max-w-full cursor-pointer items-center justify-center rounded-full border px-3 py-1 text-xs font-bold leading-tight transition-all duration-200 ${
                                      BADGE_STYLE_BY_FREQ[occ.frequency]
                                    } ${
                                      isDimmed
                                        ? 'opacity-25 grayscale-[40%]'
                                        : 'hover:-translate-y-0.5 hover:scale-[1.02]'
                                    } ${
                                      isSelected
                                        ? 'ring-2 ring-[var(--accent)] ring-offset-2 ring-offset-[var(--bg-secondary)]'
                                        : ''
                                    }`}
                                  >
                                    <span className="truncate">{label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Interactive Toast Notification */}
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed bottom-5 left-1/2 z-50 max-w-[92vw] -translate-x-1/2 truncate rounded-full border border-[var(--accent)] bg-[var(--bg-glass-strong)] px-5 py-2.5 text-sm font-semibold txt-primary shadow-2xl backdrop-blur-md transition-all duration-250 ${
          toastMessage
            ? 'translate-y-0 opacity-100'
            : 'translate-y-6 opacity-0'
        }`}
      >
        {toastMessage ?? ''}
      </div>
    </div>
  );
}
