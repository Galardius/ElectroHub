import { FREQUENCY_META } from '../../../data/maintenance';
import {
  DocumentTemplate,
  MaintenanceFrequency,
  MaintenanceRule,
  ScheduleOccurrence,
} from '../../../types/electrohub';
import { HEBREW_MONTHS } from '../../../utils/scheduleEngine';
import { DataTable, TableCell, TableHead, TableHeaderCell, TableRow } from '../../ui';
import { PrintSheetLayout } from './PrintSheetLayout';

interface AnnualScheduleSheetProps {
  doc: DocumentTemplate;
  rules: MaintenanceRule[];
  annualItems: ScheduleOccurrence[];
  printYear: number;
  todayIso: string;
}

const PRINT_TIERS: MaintenanceFrequency[] = ['monthly', 'quarterly', 'annual', 'external'];

export function AnnualScheduleSheet({
  doc,
  rules,
  annualItems,
  printYear,
  todayIso,
}: AnnualScheduleSheetProps) {
  return (
    <PrintSheetLayout
      title={doc.title}
      frequencySubtitle={`תכנית שנתית · ${printYear}`}
      iconId="schedule"
      density="tight"
      footer={
        <>
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-4 rounded-xl border border-[var(--print-border)] bg-[var(--print-surface)] px-3 py-1.5 text-[11px] font-bold text-[var(--print-ink)]">
            {PRINT_TIERS.map((tier) => (
              <span key={tier} className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: FREQUENCY_META[tier].colorHex }}
                />
                <span>{FREQUENCY_META[tier].label}</span>
              </span>
            ))}
          </div>

          <footer className="mt-2.5 grid grid-cols-3 gap-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-[var(--print-border)] bg-[var(--print-surface)] px-3 py-2 text-xs font-bold text-[var(--print-ink)]">
              <span>סה״כ מופעים:</span>
              <span className="mono-num">{annualItems.length}</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-[var(--print-border)] bg-[var(--print-surface)] px-3 py-2 text-xs font-bold text-[var(--print-ink)]">
              <span>תאריך:</span>
              <span className="mono-num text-[var(--print-ink-muted)]">{todayIso}</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-[var(--print-border)] bg-[var(--print-surface)] px-3 py-2 text-xs font-bold text-[var(--print-ink)]">
              <span>חתימה:</span>
              <span className="flex-1 border-b border-dashed border-[var(--print-border)]" />
            </div>
          </footer>
        </>
      }
    >
      <DataTable variant="print" tableClassName="text-[11px]">
        <TableHead>
          <tr>
            <TableHeaderCell variant="print" className="whitespace-nowrap px-2.5 py-2">
              מערכת / טיפול
            </TableHeaderCell>
            <TableHeaderCell variant="print" className="whitespace-nowrap px-2 py-2">
              תדירות
            </TableHeaderCell>
            {HEBREW_MONTHS.map((_, idx) => (
              <TableHeaderCell
                key={idx}
                variant="print"
                align="center"
                className="mono-num px-1 py-2 text-[10px] last:!border-l-0"
              >
                {String(idx + 1).padStart(2, '0')}
              </TableHeaderCell>
            ))}
          </tr>
        </TableHead>
        <tbody className="divide-y divide-[var(--print-border)]">
          {rules.map((rule, rIdx) => {
            const meta = FREQUENCY_META[rule.frequency];
            return (
              <TableRow key={rule.id} variant="print" striped={rIdx % 2 === 1}>
                <TableCell variant="print" className="px-2.5 py-1.5">
                  <span className="font-bold">{rule.system}</span>
                  <span className="mx-1 text-[var(--print-ink-muted)]">·</span>
                  <span className="text-[var(--print-ink-muted)]">{rule.title}</span>
                </TableCell>
                <TableCell variant="print" className="whitespace-nowrap px-2 py-1.5 font-semibold">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="inline-block h-2 w-2 rounded-full"
                      style={{ backgroundColor: meta.colorHex }}
                    />
                    <span>{meta.shortLabel}</span>
                  </span>
                </TableCell>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((m) => (
                  <TableCell
                    key={m}
                    variant="print"
                    align="center"
                    mono
                    className="whitespace-nowrap px-1 py-1.5 font-bold last:!border-l-0"
                  >
                    {rule.months.includes(m) ? (
                      <span className="inline-flex items-center justify-center gap-0.5">
                        <span
                          className="inline-block h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: meta.colorHex }}
                        />
                        <span>ש{rule.weekOfMonth}</span>
                      </span>
                    ) : (
                      ''
                    )}
                  </TableCell>
                ))}
              </TableRow>
            );
          })}
        </tbody>
      </DataTable>
    </PrintSheetLayout>
  );
}
