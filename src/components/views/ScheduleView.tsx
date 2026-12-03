import { CalendarClock, CheckCircle2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { EQUIPMENT_SCHEDULE_ORDER } from '../../data/maintenance';
import {
  EquipmentItem,
  MaintenanceFrequency,
  MaintenanceRule,
  NavSectionId,
  ScheduleOccurrence,
} from '../../types/electrohub';
import {
  getMonthsForQuarter,
  getQuarterForMonth,
  projectSchedule,
  stepPeriod,
} from '../../utils/scheduleEngine';
import { PageHeader } from '../ui';
import { ScheduleMatrixTable } from './schedule/ScheduleMatrixTable';
import { ScheduleRuleModal } from './schedule/ScheduleRuleModal';
import { ScheduleToolbar } from './schedule/ScheduleToolbar';
import { ExpandedRowState, QuickAddTarget, ViewSpan } from './schedule/scheduleHelpers';

interface ScheduleViewProps {
  rules: MaintenanceRule[];
  equipment?: EquipmentItem[];
  faultsCount?: number;
  completedOccurrences?: Record<string, string>;
  highlightedId?: string | null;
  settingsUnlocked: boolean;
  onAddRule?: (rule: MaintenanceRule) => void;
  onUpdateRule?: (rule: MaintenanceRule) => void;
  onDeleteRule?: (ruleId: string) => void;
  onRequirePin?: (callback: () => void) => void;
  onOpenSettingsForEdit: () => void;
  onNavigate?: (section: NavSectionId) => void;
  onOpenEquipment?: (equipmentId: string) => void;
  onOpenDocument?: (docId: string) => void;
}

export function ScheduleView({
  rules,
  equipment = [],
  completedOccurrences = {},
  highlightedId,
  settingsUnlocked,
  onAddRule,
  onUpdateRule,
  onDeleteRule,
  onRequirePin,
  onOpenSettingsForEdit,
  onOpenEquipment,
  onOpenDocument,
}: ScheduleViewProps) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const currentQuarter = getQuarterForMonth(currentMonth);
  const currentWeekOfMonth = Math.min(4, Math.max(1, Math.ceil(now.getDate() / 7))) as
    | 1
    | 2
    | 3
    | 4;

  const [viewSpan, setViewSpan] = useState<ViewSpan>('quarter');
  const [year, setYear] = useState<number>(currentYear);
  const [month, setMonth] = useState<number>(currentMonth);
  const [quarter, setQuarter] = useState<1 | 2 | 3 | 4>(currentQuarter);
  const [frequencyFilter, setFrequencyFilter] = useState<MaintenanceFrequency | 'all'>('all');
  const [animKey, setAnimKey] = useState(0);
  const [expandedRow, setExpandedRow] = useState<ExpandedRowState | null>(null);

  // Modal state (Add or Edit)
  const [modalOpen, setModalOpen] = useState(false);
  const [quickAddTarget, setQuickAddTarget] = useState<QuickAddTarget | null>(null);
  const [editingRule, setEditingRule] = useState<MaintenanceRule | null>(null);

  useEffect(() => {
    setExpandedRow(null);
    setAnimKey((k) => k + 1);
  }, [viewSpan, year, month, quarter, frequencyFilter]);

  useEffect(() => {
    if (!highlightedId) return;
    setFrequencyFilter('all');
    const matchedRule = rules.find((r) => r.id === highlightedId);
    if (matchedRule && matchedRule.months.length > 0) {
      if (viewSpan === 'month' && !matchedRule.months.includes(month)) {
        const targetM = matchedRule.months[0];
        setMonth(targetM);
        setQuarter(getQuarterForMonth(targetM));
      } else if (viewSpan === 'quarter') {
        const currentQuarterMonths = getMonthsForQuarter(quarter);
        const inCurrentQuarter = matchedRule.months.some((m) =>
          currentQuarterMonths.includes(m)
        );
        if (!inCurrentQuarter) {
          const targetM = matchedRule.months[0];
          setQuarter(getQuarterForMonth(targetM));
          setMonth(targetM);
        }
      }
    }
    const timer = window.setTimeout(() => {
      const el = document.querySelector(
        `[data-rule-id="${highlightedId}"], [data-rule-ids*="${highlightedId}"]`
      );
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 260);
    return () => window.clearTimeout(timer);
  }, [highlightedId, rules]);

  const allYearOccurrences = useMemo(
    () =>
      projectSchedule(rules, {
        year,
        quarter: 'all',
        frequency: 'all',
      }),
    [rules, year]
  );

  const allPeriodOccurrences = useMemo(() => {
    if (viewSpan === 'month') {
      return allYearOccurrences.filter((occ) => occ.month === month);
    }
    if (viewSpan === 'quarter') {
      const qMonths = getMonthsForQuarter(quarter);
      return allYearOccurrences.filter((occ) => qMonths.includes(occ.month));
    }
    return allYearOccurrences;
  }, [allYearOccurrences, viewSpan, month, quarter]);

  const periodSummary = useMemo(() => {
    const total = allPeriodOccurrences.length;
    const completed = allPeriodOccurrences.filter((occ) =>
      Boolean(completedOccurrences[occ.occurrenceKey])
    ).length;
    return {
      total,
      remaining: Math.max(0, total - completed),
    };
  }, [allPeriodOccurrences, completedOccurrences]);

  const occurrences = useMemo(() => {
    if (frequencyFilter === 'all') return allPeriodOccurrences;
    return allPeriodOccurrences.filter((occ) => occ.frequency === frequencyFilter);
  }, [allPeriodOccurrences, frequencyFilter]);

  const allOrderedSystems = useMemo(() => {
    const existingSystems = new Set(rules.map((r) => r.system));
    const ordered: string[] = [];
    for (const sys of EQUIPMENT_SCHEDULE_ORDER) {
      if (existingSystems.has(sys)) ordered.push(sys);
    }
    for (const r of rules) {
      if (!ordered.includes(r.system)) ordered.push(r.system);
    }
    return ordered;
  }, [rules]);

  const matrixSystems = useMemo(() => {
    if (frequencyFilter !== 'all') {
      const active = new Set(occurrences.map((occ) => occ.system));
      return allOrderedSystems.filter((sys) => active.has(sys));
    }
    return allOrderedSystems;
  }, [allOrderedSystems, occurrences, frequencyFilter]);

  const systemDepartmentMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const r of rules) {
      if (!map.has(r.system) && r.department) {
        map.set(r.system, r.department);
      }
    }
    return map;
  }, [rules]);

  const quarterMonths = getMonthsForQuarter(quarter);

  const runProtected = (action: () => void) => {
    if (settingsUnlocked) {
      action();
    } else if (onRequirePin) {
      onRequirePin(action);
    } else {
      onOpenSettingsForEdit();
    }
  };

  const handleOpenQuickAdd = (
    system: string,
    targetMonth: number,
    weekOfMonth: 1 | 2 | 3 | 4
  ) => {
    runProtected(() => {
      setEditingRule(null);
      setQuickAddTarget({ system, month: targetMonth, weekOfMonth });
      setModalOpen(true);
    });
  };

  const handleEditRule = (rule: MaintenanceRule) => {
    runProtected(() => {
      setQuickAddTarget(null);
      setEditingRule(rule);
      setModalOpen(true);
    });
  };

  const handleDeleteRule = (ruleId: string) => {
    runProtected(() => {
      onDeleteRule?.(ruleId);
      setExpandedRow(null);
    });
  };

  const handleSaveRule = (rule: MaintenanceRule, isEdit: boolean) => {
    if (isEdit) {
      onUpdateRule?.(rule);
    } else {
      onAddRule?.(rule);
    }
  };

  const handleDrillToMonth = (targetMonth: number) => {
    setMonth(targetMonth);
    setQuarter(getQuarterForMonth(targetMonth));
    setViewSpan('month');
    setExpandedRow(null);
  };

  const handleStepMonth = (delta: -1 | 1) => {
    const idx = year * 12 + (month - 1) + delta;
    const nextYear = Math.floor(idx / 12);
    const nextMonth = (((idx % 12) + 12) % 12) + 1;
    setYear(nextYear);
    setMonth(nextMonth);
    setQuarter(getQuarterForMonth(nextMonth));
  };

  const handleStepPeriod = (delta: -1 | 1) => {
    if (viewSpan === 'month') {
      handleStepMonth(delta);
      return;
    }
    if (viewSpan === 'quarter') {
      const next = stepPeriod(year, quarter, delta);
      setYear(next.year);
      setQuarter(next.quarter);
      setMonth(getMonthsForQuarter(next.quarter)[0]);
      return;
    }
    setYear((y) => y + delta);
  };

  const toggleCellAccordion = (
    system: string,
    targetMonth: number,
    items: ScheduleOccurrence[],
    week?: 1 | 2 | 3 | 4
  ) => {
    if (items.length === 0) return;
    const cellKey = week ? `cell-${system}-${targetMonth}-${week}` : `cell-${system}-${targetMonth}`;
    setExpandedRow((prev) => {
      if (prev && prev.system === system && prev.focusKey === cellKey) {
        return null;
      }
      return { system, items, focusKey: cellKey };
    });
  };

  const toggleSystemRowAccordion = (system: string, systemItems: ScheduleOccurrence[]) => {
    if (systemItems.length === 0) return;
    const rowKey = `row-${system}`;
    setExpandedRow((prev) => {
      if (prev && prev.system === system && prev.focusKey === rowKey) {
        return null;
      }
      return { system, items: systemItems, focusKey: rowKey };
    });
  };

  const totalLabel =
    viewSpan === 'month'
      ? 'סך הכול טיפולים החודש'
      : viewSpan === 'quarter'
        ? 'סך הכול טיפולים ברבעון'
        : 'סך הכול טיפולים השנה';

  return (
    <div className="space-y-6">
      <PageHeader title="לוח טיפולים" />

      <ScheduleToolbar
        viewSpan={viewSpan}
        year={year}
        onChangeViewSpan={setViewSpan}
        onStepPeriod={handleStepPeriod}
      />

      {/* Two-Card Period Summary Strip */}
      <section
        data-testid="schedule-summary-cards"
        className="grid grid-cols-1 gap-3.5 sm:grid-cols-2"
      >
        <div
          data-testid="summary-total-card"
          className="glass-card flex min-h-[84px] items-center justify-between gap-3 px-4 py-3.5 text-right"
        >
          <div>
            <div className="text-xs font-medium txt-secondary">{totalLabel}</div>
            <div className="mono-num mt-0.5 text-2xl font-bold txt-primary">
              {periodSummary.total}
            </div>
          </div>
          <div className="vision-icon-badge flex h-10 w-10 shrink-0 items-center justify-center">
            <CalendarClock className="h-4.5 w-4.5 txt-accent" />
          </div>
        </div>

        <div
          data-testid="summary-remaining-card"
          className="glass-card flex min-h-[84px] items-center justify-between gap-3 px-4 py-3.5 text-right"
        >
          <div>
            <div className="text-xs font-medium txt-secondary">טיפולים שנותרו לביצוע</div>
            <div className="mono-num mt-0.5 text-2xl font-bold txt-accent">
              {periodSummary.remaining}
            </div>
          </div>
          <div className="vision-icon-badge flex h-10 w-10 shrink-0 items-center justify-center">
            <CheckCircle2 className="h-4.5 w-4.5 txt-accent" />
          </div>
        </div>
      </section>

      <ScheduleMatrixTable
        viewSpan={viewSpan}
        year={year}
        month={month}
        quarterMonths={quarterMonths}
        currentYear={currentYear}
        currentMonth={currentMonth}
        currentWeekOfMonth={currentWeekOfMonth}
        animKey={animKey}
        matrixSystems={matrixSystems}
        occurrences={occurrences}
        highlightedId={highlightedId}
        expandedRow={expandedRow}
        frequencyFilter={frequencyFilter}
        rules={rules}
        equipment={equipment}
        onDrillToMonth={handleDrillToMonth}
        onOpenQuickAdd={handleOpenQuickAdd}
        onToggleCellAccordion={toggleCellAccordion}
        onToggleSystemRowAccordion={toggleSystemRowAccordion}
        onToggleFrequencyFilter={(freq) =>
          setFrequencyFilter((prev) => (prev === freq ? 'all' : freq))
        }
        onEditRule={handleEditRule}
        onDeleteRule={handleDeleteRule}
        onOpenEquipment={onOpenEquipment}
        onOpenDocument={onOpenDocument}
        onCloseAccordion={() => setExpandedRow(null)}
      />

      <ScheduleRuleModal
        open={modalOpen}
        initialTarget={quickAddTarget}
        editingRule={editingRule}
        systems={allOrderedSystems}
        systemDepartmentMap={systemDepartmentMap}
        onSave={handleSaveRule}
        onClose={() => {
          setModalOpen(false);
          setQuickAddTarget(null);
          setEditingRule(null);
        }}
      />
    </div>
  );
}
