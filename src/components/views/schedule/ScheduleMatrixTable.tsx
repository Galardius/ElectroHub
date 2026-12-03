import { Plus } from 'lucide-react';
import { Fragment, MouseEvent } from 'react';
import { FREQUENCY_META } from '../../../data/maintenance';
import {
  EquipmentItem,
  MaintenanceFrequency,
  MaintenanceRule,
  ScheduleOccurrence,
} from '../../../types/electrohub';
import { HEBREW_MONTHS } from '../../../utils/scheduleEngine';
import {
  DataTable,
  EmptyState,
  FrequencyBadge,
  SurfaceCard,
  TableHead,
  TableHeaderCell,
} from '../../ui';
import { ScheduleAccordionRow } from './ScheduleAccordionRow';
import {
  ExpandedRowState,
  FREQUENCIES,
  HEBREW_MONTHS_SHORT,
  WEEK_META,
  WEEKS,
  ViewSpan,
  renderMixedText,
} from './scheduleHelpers';

const UNIFORM_HEADER_TEXT = '!text-[#000000] dark:!text-[#f8fafc]';

const FREQ_BORDER_VAR: Record<MaintenanceFrequency, string> = {
  monthly: 'var(--freq-monthly)',
  quarterly: 'var(--freq-quarterly)',
  annual: 'var(--freq-annual)',
  external: 'var(--freq-external)',
};

interface ScheduleMatrixTableProps {
  viewSpan: ViewSpan;
  year: number;
  quarterMonths: [number, number, number];
  currentYear: number;
  currentMonth: number;
  currentWeekOfMonth: 1 | 2 | 3 | 4;
  animKey: number;
  matrixSystems: string[];
  occurrences: ScheduleOccurrence[];
  highlightedId?: string | null;
  expandedRow: ExpandedRowState | null;
  frequencyFilter: MaintenanceFrequency | 'all';
  rules: MaintenanceRule[];
  equipment: EquipmentItem[];
  onDrillToMonth: (month: number) => void;
  onOpenQuickAdd: (system: string, month: number, weekOfMonth: 1 | 2 | 3 | 4) => void;
  onToggleCellAccordion: (
    system: string,
    month: number,
    items: ScheduleOccurrence[],
    week?: 1 | 2 | 3 | 4
  ) => void;
  onToggleSystemRowAccordion: (system: string, items: ScheduleOccurrence[]) => void;
  onToggleFrequencyFilter: (freq: MaintenanceFrequency) => void;
  onEditRule: (rule: MaintenanceRule) => void;
  onDeleteRule: (ruleId: string) => void;
  onOpenEquipment?: (equipmentId: string) => void;
  onOpenDocument?: (docId: string) => void;
  onCloseAccordion: () => void;
  month: number;
}

export function ScheduleMatrixTable({
  viewSpan,
  year,
  month,
  quarterMonths,
  currentYear,
  currentMonth,
  currentWeekOfMonth,
  animKey,
  matrixSystems,
  occurrences,
  highlightedId,
  expandedRow,
  frequencyFilter,
  rules,
  equipment,
  onDrillToMonth,
  onOpenQuickAdd,
  onToggleCellAccordion,
  onToggleSystemRowAccordion,
  onToggleFrequencyFilter,
  onEditRule,
  onDeleteRule,
  onOpenEquipment,
  onOpenDocument,
  onCloseAccordion,
}: ScheduleMatrixTableProps) {
  const totalCols = viewSpan === 'month' ? 4 : 13;
  const isCurrentYear = year === currentYear;

  const handleRowMouseMove = (e: MouseEvent<HTMLTableRowElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    e.currentTarget.style.setProperty('--spot-x', `${xPct.toFixed(1)}%`);
  };

  const testId =
    viewSpan === 'month'
      ? 'monthly-matrix-table'
      : viewSpan === 'quarter'
        ? 'quarterly-matrix-table'
        : 'annual-matrix-table';

  const tableClassName = 'w-full min-w-[780px] table-fixed';

  return (
    <div className="space-y-3">
      <SurfaceCard
        as="section"
        padding="none"
        className="w-full overflow-hidden border-[var(--border-strong)]"
      >
        {/* Accent Top Line */}
        <div
          className="h-0.5 w-full"
          style={{
            background: 'linear-gradient(90deg, transparent, var(--accent), transparent)',
          }}
        />

        {matrixSystems.length === 0 ? (
          <EmptyState bare message="אין טיפולים התואמים לסינון הנבחר." />
        ) : (
          <DataTable testId={testId} tableClassName={tableClassName}>
            <TableHead>
              {/* MONTHLY HEADER (No weeks) */}
              {viewSpan === 'month' && (
                <tr>
                  <TableHeaderCell
                    scope="col"
                    stickyRight
                    align="right"
                    className={`w-[155px] px-3 py-2.5 shadow-[-2px_0_8px_-4px_rgba(0,0,0,0.18)] dark:shadow-[-2px_0_10px_-4px_rgba(0,0,0,0.55)] sm:w-[190px] sm:px-4 ${UNIFORM_HEADER_TEXT}`}
                  >
                    שם הציוד
                  </TableHeaderCell>
                  <TableHeaderCell
                    scope="col"
                    align="center"
                    className={`w-[130px] border-r border-[var(--border-strong)] bg-[var(--bg-secondary)]/95 px-2 py-2.5 sm:w-[150px] ${UNIFORM_HEADER_TEXT}`}
                  >
                    תדירות
                  </TableHeaderCell>
                  <TableHeaderCell
                    scope="col"
                    align="right"
                    className={`border-r border-[var(--border-strong)] bg-[var(--bg-secondary)]/95 px-3 py-2.5 sm:px-4 ${UNIFORM_HEADER_TEXT}`}
                  >
                    פירוט הטיפול
                  </TableHeaderCell>
                  <TableHeaderCell
                    scope="col"
                    align="right"
                    className={`w-[180px] border-r border-[var(--border-strong)] bg-[var(--bg-secondary)]/95 px-3 py-2.5 sm:w-[210px] sm:px-4 ${UNIFORM_HEADER_TEXT}`}
                  >
                    אחראי ביצוע
                  </TableHeaderCell>
                </tr>
              )}

              {/* QUARTERLY HEADER (2 rows: 3 months -> 4 narrow weeks each) */}
              {viewSpan === 'quarter' && (
                <>
                  <tr>
                    <TableHeaderCell
                      scope="col"
                      rowSpan={2}
                      stickyRight
                      align="right"
                      className={`w-[155px] border-b border-[var(--border-strong)] px-3 py-2.5 shadow-[-2px_0_8px_-4px_rgba(0,0,0,0.18)] dark:shadow-[-2px_0_10px_-4px_rgba(0,0,0,0.55)] sm:w-[190px] sm:px-4 ${UNIFORM_HEADER_TEXT}`}
                    >
                      שם הציוד
                    </TableHeaderCell>
                    {quarterMonths.map((m) => {
                      const isCurrentMonth = isCurrentYear && m === currentMonth;
                      return (
                        <TableHeaderCell
                          key={m}
                          scope="colgroup"
                          colSpan={4}
                          align="center"
                          highlighted={isCurrentMonth}
                          className={`border-r border-b border-[var(--border-strong)] px-2 py-2 ${
                            isCurrentMonth ? '' : 'bg-[var(--bg-secondary)]/95'
                          } ${UNIFORM_HEADER_TEXT}`}
                        >
                          <button
                            type="button"
                            onClick={() => onDrillToMonth(m)}
                            className={`inline-flex items-center justify-center gap-1.5 rounded-[var(--radius-control)] px-2 py-0.5 text-xs font-extrabold transition-opacity cursor-pointer hover:opacity-75 ${UNIFORM_HEADER_TEXT}`}
                          >
                            <span>{HEBREW_MONTHS[m - 1]}</span>
                            {isCurrentMonth && (
                              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)] animate-pulse" />
                            )}
                          </button>
                        </TableHeaderCell>
                      );
                    })}
                  </tr>
                  <tr>
                    {quarterMonths.flatMap((m) =>
                      WEEKS.map((w) => {
                        const isCurrentWeek =
                          isCurrentYear && m === currentMonth && w === currentWeekOfMonth;
                        return (
                          <TableHeaderCell
                            key={`q-head-${m}-${w}`}
                            scope="col"
                            align="center"
                            highlighted={isCurrentWeek}
                            className={`px-1 py-1.5 text-[11px] font-semibold ${UNIFORM_HEADER_TEXT} ${
                              w === 1
                                ? 'border-r border-[var(--border-strong)]'
                                : 'border-r border-[var(--border-subtle)]'
                            }`}
                          >
                            {renderMixedText(WEEK_META[w].short)}
                          </TableHeaderCell>
                        );
                      })
                    )}
                  </tr>
                </>
              )}

              {/* ANNUAL HEADER (No weeks) */}
              {viewSpan === 'year' && (
                <tr>
                  <TableHeaderCell
                    scope="col"
                    stickyRight
                    align="right"
                    className={`w-[155px] px-3 py-2.5 shadow-[-2px_0_8px_-4px_rgba(0,0,0,0.18)] dark:shadow-[-2px_0_10px_-4px_rgba(0,0,0,0.55)] sm:w-[190px] sm:px-4 ${UNIFORM_HEADER_TEXT}`}
                  >
                    שם הציוד
                  </TableHeaderCell>
                  {Array.from({ length: 12 }, (_, idx) => {
                    const m = idx + 1;
                    const isCurrentMonth = isCurrentYear && m === currentMonth;
                    const isQuarterStart = idx % 3 === 0;
                    return (
                      <TableHeaderCell
                        key={`m-head-${m}`}
                        scope="col"
                        align="center"
                        highlighted={isCurrentMonth}
                        className={`px-1 py-2.5 ${
                          isCurrentMonth ? '' : 'bg-[var(--bg-secondary)]/95'
                        } ${UNIFORM_HEADER_TEXT} ${
                          isQuarterStart
                            ? 'border-r border-[var(--border-strong)]'
                            : 'border-r border-[var(--border-subtle)]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onDrillToMonth(m)}
                          className={`rounded-md px-1 py-0.5 text-xs font-extrabold transition-opacity cursor-pointer hover:opacity-75 ${UNIFORM_HEADER_TEXT}`}
                        >
                          {HEBREW_MONTHS_SHORT[idx]}
                        </button>
                      </TableHeaderCell>
                    );
                  })}
                </tr>
              )}

              {/* Accent Scan Beam */}
              <tr>
                <td colSpan={totalCols} className="border-b border-[var(--border-strong)] p-0">
                  <div className="relative h-[2px] w-full overflow-hidden bg-[var(--border-subtle)]/35">
                    <div
                      className="table-scan-beam absolute inset-y-0 w-1/3"
                      style={{
                        background:
                          'linear-gradient(90deg, transparent 0%, var(--accent) 35%, var(--accent-light) 55%, var(--accent) 75%, transparent 100%)',
                        boxShadow: '0 0 10px rgba(var(--accent-rgb), 0.7)',
                      }}
                    />
                  </div>
                </td>
              </tr>
            </TableHead>

            <tbody key={animKey} className="divide-y divide-[var(--border-strong)]">
              {matrixSystems.map((system, rowIdx) => {
                const systemOccurrences = occurrences.filter((o) => o.system === system);
                const hasItems = systemOccurrences.length > 0;
                const isExpanded = expandedRow?.system === system;
                const uniqueResponsibles = Array.from(
                  new Set(systemOccurrences.map((o) => o.responsible))
                );

                return (
                  <Fragment key={system}>
                    <tr
                      onMouseMove={handleRowMouseMove}
                      onClick={() => onToggleSystemRowAccordion(system, systemOccurrences)}
                      style={{ animationDelay: `${rowIdx * 18}ms` }}
                      className={`animate-schedule-row schedule-row-spotlight group transition-colors duration-200 hover:bg-[rgba(var(--accent-rgb),0.04)] ${
                        hasItems ? 'cursor-pointer' : ''
                      } ${
                        isExpanded
                          ? 'bg-[rgba(var(--accent-rgb),0.055)]'
                          : 'even:bg-[var(--surface-zebra)]'
                      }`}
                    >
                      {/* Sticky Right Column: Equipment Name */}
                      <th
                        scope="row"
                        className={`sticky right-0 z-10 bg-[var(--bg-secondary)]/95 px-3 py-2 text-right align-middle text-xs font-extrabold backdrop-blur-sm shadow-[-2px_0_8px_-4px_rgba(0,0,0,0.18)] dark:shadow-[-2px_0_10px_-4px_rgba(0,0,0,0.55)] transition-opacity sm:px-4 sm:text-[13.5px] ${UNIFORM_HEADER_TEXT}`}
                      >
                        {renderMixedText(system)}
                      </th>

                      {/* MONTHLY BODY (No weeks) */}
                      {viewSpan === 'month' && (
                        <>
                          <td className="group/cell relative border-r border-[var(--border-strong)] px-2 py-2 text-center align-middle">
                            {systemOccurrences.length === 0 ? (
                              <div className="flex min-h-[32px] items-center justify-center">
                                <span className="text-xs txt-muted/50 group-hover/cell:hidden">
                                  —
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenQuickAdd(system, month, 1);
                                  }}
                                  title={`הוסף טיפול ל${system}`}
                                  aria-label={`הוסף טיפול ל${system}`}
                                  className="hidden h-6 w-6 items-center justify-center rounded-[7px] border border-dashed border-[var(--accent)]/70 txt-accent transition-all duration-150 group-hover/cell:inline-flex hover:bg-[rgba(var(--accent-rgb),0.14)] cursor-pointer"
                                >
                                  <Plus className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            ) : (
                              <>
                                <div className="flex min-h-[32px] flex-wrap items-center justify-center gap-1.5">
                                  {systemOccurrences.map((occ) => (
                                    <button
                                      key={occ.occurrenceKey}
                                      type="button"
                                      data-rule-id={occ.ruleId}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onToggleSystemRowAccordion(system, systemOccurrences);
                                      }}
                                      className={`inline-flex cursor-pointer rounded-[var(--radius-control)] ${
                                        highlightedId === occ.ruleId ? 'electric-highlight' : ''
                                      }`}
                                    >
                                      <span
                                        style={{ borderColor: FREQ_BORDER_VAR[occ.frequency] }}
                                        className="control-radius inline-flex h-7 w-[92px] items-center justify-center border-2 bg-[var(--bg-secondary)] px-2 text-xs font-bold leading-none whitespace-nowrap !text-[#000000] dark:!text-[#f8fafc]"
                                      >
                                        {FREQUENCY_META[occ.frequency].shortLabel}
                                      </span>
                                    </button>
                                  ))}
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenQuickAdd(system, month, 1);
                                  }}
                                  title={`הוסף טיפול נוסף ל${system}`}
                                  aria-label={`הוסף טיפול נוסף ל${system}`}
                                  className="absolute top-0.5 left-0.5 inline-flex h-4 w-4 items-center justify-center rounded-[4px] border border-dashed border-[var(--accent)]/70 bg-[var(--bg-secondary)]/95 txt-accent opacity-0 scale-90 transition-all duration-150 group-hover/cell:opacity-100 group-hover/cell:scale-100 hover:bg-[rgba(var(--accent-rgb),0.14)] cursor-pointer"
                                >
                                  <Plus className="h-2.5 w-2.5" />
                                </button>
                              </>
                            )}
                          </td>

                          <td className="border-r border-[var(--border-strong)] px-3 py-2 text-right align-middle text-xs sm:px-4">
                            {systemOccurrences.length === 0 ? (
                              <span className="txt-muted/50">—</span>
                            ) : (
                              <div className="space-y-1">
                                {systemOccurrences.map((occ) => (
                                  <div
                                    key={`${occ.occurrenceKey}-title`}
                                    className={`truncate font-semibold ${
                                      highlightedId === occ.ruleId ? 'txt-accent' : 'txt-primary'
                                    }`}
                                  >
                                    {renderMixedText(occ.title)}
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>

                          <td className="border-r border-[var(--border-strong)] px-3 py-2 text-right align-middle text-xs sm:px-4">
                            {uniqueResponsibles.length === 0 ? (
                              <span className="txt-muted/50">—</span>
                            ) : (
                              <div className="space-y-1 txt-secondary">
                                {uniqueResponsibles.map((resp) => (
                                  <div key={resp} className="truncate font-medium">
                                    {resp}
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                        </>
                      )}

                      {/* QUARTERLY BODY (12 narrow week columns: 3 months × 4 weeks) */}
                      {viewSpan === 'quarter' &&
                        quarterMonths.flatMap((m) =>
                          WEEKS.map((w) => {
                            const slotItems = systemOccurrences.filter(
                              (occ) => occ.month === m && occ.weekOfMonth === w
                            );
                            const isCurrentWeek =
                              isCurrentYear && m === currentMonth && w === currentWeekOfMonth;
                            const cellKey = `cell-${system}-${m}-${w}`;
                            const isFocused = isExpanded && expandedRow?.focusKey === cellKey;

                            return (
                              <td
                                key={`${system}-${m}-w${w}`}
                                className={`group/cell relative px-1 py-2 text-center align-middle ${
                                  w === 1
                                    ? 'border-r border-[var(--border-strong)]'
                                    : 'border-r border-[var(--border-subtle)]'
                                } ${isCurrentWeek ? 'bg-[rgba(var(--accent-rgb),0.04)]' : ''}`}
                              >
                                {slotItems.length === 0 ? (
                                  <div className="flex min-h-[32px] items-center justify-center">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onOpenQuickAdd(system, m, w);
                                      }}
                                      title={`הוסף טיפול ל${system} (${HEBREW_MONTHS[m - 1]} · ${WEEK_META[w].label})`}
                                      aria-label={`הוסף טיפול ל${system} בחודש ${HEBREW_MONTHS[m - 1]} בשבוע ${w}`}
                                      className="inline-flex h-6 w-6 items-center justify-center rounded-[7px] border border-dashed border-[var(--accent)]/70 txt-accent opacity-0 scale-90 transition-all duration-150 group-hover/cell:opacity-100 group-hover/cell:scale-100 hover:bg-[rgba(var(--accent-rgb),0.15)] cursor-pointer"
                                    >
                                      <Plus className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                ) : (
                                  <div className="flex min-h-[32px] items-center justify-center">
                                    <button
                                      type="button"
                                      data-rule-id={slotItems[0].ruleId}
                                      data-rule-ids={slotItems.map((i) => i.ruleId).join(',')}
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onToggleCellAccordion(system, m, slotItems, w);
                                      }}
                                      title={slotItems.map((ci) => ci.title).join(' · ')}
                                      className={`inline-flex items-center justify-center rounded-[8px] p-0.5 transition-transform cursor-pointer ${
                                        isFocused
                                          ? 'ring-2 ring-[var(--accent)] ring-offset-1 ring-offset-transparent'
                                          : ''
                                      } ${
                                        slotItems.some((i) => i.ruleId === highlightedId)
                                          ? 'electric-highlight'
                                          : ''
                                      }`}
                                    >
                                      {slotItems.length === 1 ? (
                                        <FrequencyBadge
                                          frequency={slotItems[0].frequency}
                                          variant="square"
                                          size="sm"
                                          pulseDot={isCurrentWeek}
                                        />
                                      ) : (
                                        <span className="grid grid-cols-2 gap-1">
                                          {slotItems.slice(0, 4).map((ci) => (
                                            <FrequencyBadge
                                              key={ci.occurrenceKey}
                                              frequency={ci.frequency}
                                              variant="square"
                                              size="sm"
                                              pulseDot={isCurrentWeek}
                                            />
                                          ))}
                                        </span>
                                      )}
                                    </button>

                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onOpenQuickAdd(system, m, w);
                                      }}
                                      title={`הוסף טיפול נוסף ל${system} (${HEBREW_MONTHS[m - 1]} · ${WEEK_META[w].label})`}
                                      aria-label={`הוסף טיפול נוסף ל${system} בחודש ${HEBREW_MONTHS[m - 1]} בשבוע ${w}`}
                                      className="absolute top-0.5 left-0.5 inline-flex h-4 w-4 items-center justify-center rounded-[4px] border border-dashed border-[var(--accent)]/70 bg-[var(--bg-secondary)]/95 txt-accent opacity-0 scale-90 transition-all duration-150 group-hover/cell:opacity-100 group-hover/cell:scale-100 hover:bg-[rgba(var(--accent-rgb),0.15)] cursor-pointer"
                                    >
                                      <Plus className="h-2.5 w-2.5" />
                                    </button>
                                  </div>
                                )}
                              </td>
                            );
                          })
                        )}

                      {/* ANNUAL BODY (12 month columns, no weeks) */}
                      {viewSpan === 'year' &&
                        Array.from({ length: 12 }, (_, idx) => {
                          const m = idx + 1;
                          const isCurrentMonth = isCurrentYear && m === currentMonth;
                          const isQuarterStart = idx % 3 === 0;
                          const cellItems = systemOccurrences.filter((o) => o.month === m);
                          const cellKey = `cell-${system}-${m}`;
                          const isFocused = isExpanded && expandedRow?.focusKey === cellKey;

                          return (
                            <td
                              key={`${system}-${m}`}
                              className={`group/cell relative px-1 py-2 text-center align-middle ${
                                isQuarterStart
                                  ? 'border-r border-[var(--border-strong)]'
                                  : 'border-r border-[var(--border-subtle)]'
                              } ${isCurrentMonth ? 'bg-[rgba(var(--accent-rgb),0.04)]' : ''}`}
                            >
                              {cellItems.length === 0 ? (
                                <div className="flex min-h-[32px] items-center justify-center">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onOpenQuickAdd(system, m, 1);
                                    }}
                                    title={`הוסף טיפול ל${system} (${HEBREW_MONTHS[m - 1]})`}
                                    aria-label={`הוסף טיפול ל${system} בחודש ${HEBREW_MONTHS[m - 1]}`}
                                    className="inline-flex h-6 w-6 items-center justify-center rounded-[7px] border border-dashed border-[var(--accent)]/70 txt-accent opacity-0 scale-90 transition-all duration-150 group-hover/cell:opacity-100 group-hover/cell:scale-100 hover:bg-[rgba(var(--accent-rgb),0.15)] cursor-pointer"
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <div className="flex min-h-[32px] items-center justify-center">
                                  <button
                                    type="button"
                                    data-rule-id={cellItems[0].ruleId}
                                    data-rule-ids={cellItems.map((i) => i.ruleId).join(',')}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onToggleCellAccordion(system, m, cellItems);
                                    }}
                                    title={cellItems.map((ci) => ci.title).join(' · ')}
                                    className={`inline-flex items-center justify-center rounded-[8px] p-0.5 transition-transform cursor-pointer ${
                                      isFocused
                                        ? 'ring-2 ring-[var(--accent)] ring-offset-1 ring-offset-transparent'
                                        : ''
                                    } ${
                                      cellItems.some((i) => i.ruleId === highlightedId)
                                        ? 'electric-highlight'
                                        : ''
                                    }`}
                                  >
                                    {cellItems.length === 1 ? (
                                      <FrequencyBadge
                                        frequency={cellItems[0].frequency}
                                        variant="square"
                                        size="sm"
                                      />
                                    ) : (
                                      <span className="grid grid-cols-2 gap-1">
                                        {cellItems.slice(0, 4).map((ci) => (
                                          <FrequencyBadge
                                            key={ci.occurrenceKey}
                                            frequency={ci.frequency}
                                            variant="square"
                                            size="sm"
                                          />
                                        ))}
                                      </span>
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onOpenQuickAdd(system, m, 1);
                                    }}
                                    title={`הוסף טיפול נוסף ל${system} (${HEBREW_MONTHS[m - 1]})`}
                                    aria-label={`הוסף טיפול נוסף ל${system} בחודש ${HEBREW_MONTHS[m - 1]}`}
                                    className="absolute top-0.5 left-0.5 inline-flex h-4 w-4 items-center justify-center rounded-[4px] border border-dashed border-[var(--accent)]/70 bg-[var(--bg-secondary)]/95 txt-accent opacity-0 scale-90 transition-all duration-150 group-hover/cell:opacity-100 group-hover/cell:scale-100 hover:bg-[rgba(var(--accent-rgb),0.15)] cursor-pointer"
                                  >
                                    <Plus className="h-2.5 w-2.5" />
                                  </button>
                                </div>
                              )}
                            </td>
                          );
                        })}
                    </tr>

                    {isExpanded && expandedRow && (
                      <ScheduleAccordionRow
                        expandedRow={expandedRow}
                        totalCols={totalCols}
                        viewSpan={viewSpan}
                        rules={rules}
                        equipment={equipment}
                        onDrillToMonth={onDrillToMonth}
                        onEditRule={onEditRule}
                        onDeleteRule={onDeleteRule}
                        onOpenEquipment={onOpenEquipment}
                        onOpenDocument={onOpenDocument}
                        onClose={onCloseAccordion}
                      />
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </DataTable>
        )}
      </SurfaceCard>

      {/* Right-aligned Color Legend OUTSIDE the table */}
      <div
        data-testid="schedule-color-legend"
        className="flex flex-wrap items-center justify-start gap-2"
      >
        <div className="control-radius inline-flex flex-wrap items-center gap-3 border border-theme bg-[var(--bg-secondary)]/85 px-3.5 py-1.5">
          <span className="text-xs font-bold txt-muted">סינון:</span>
          {FREQUENCIES.map((tier) => {
            const active = frequencyFilter === tier;
            return (
              <button
                key={tier}
                type="button"
                onClick={() => onToggleFrequencyFilter(tier)}
                aria-pressed={active}
                title={`סנן לפי ${FREQUENCY_META[tier].label}`}
                className={`inline-flex items-center gap-2 rounded-md px-1.5 py-0.5 text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[rgba(var(--accent-rgb),0.12)] txt-accent ring-1 ring-[var(--accent)]/50'
                    : 'txt-secondary hover:txt-primary'
                }`}
              >
                <FrequencyBadge frequency={tier} variant="square" size="sm" />
                <span>{FREQUENCY_META[tier].shortLabel}</span>
              </button>
            );
          })}
          {frequencyFilter !== 'all' && (
            <button
              type="button"
              onClick={() => onToggleFrequencyFilter(frequencyFilter)}
              className="rounded-md border border-theme bg-inner px-2 py-0.5 text-[11px] font-bold txt-accent hover:border-[var(--accent)] cursor-pointer"
            >
              הצג הכל
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
