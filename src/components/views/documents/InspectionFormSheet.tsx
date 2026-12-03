import { DocumentTemplate, InspectionSubForm } from '../../../types/electrohub';
import { DataTable, TableCell, TableHead, TableHeaderCell, TableRow } from '../../ui';
import { PrintSheetLayout } from './PrintSheetLayout';

export interface SubFormEntryState {
  checks: Record<string, boolean>;
  values: Record<string, string>;
  notes: string;
  performerName: string;
  date: string;
  signature: string;
}

interface InspectionFormSheetProps {
  doc: DocumentTemplate;
  subForm: InspectionSubForm;
  entry: SubFormEntryState;
  onToggleCheck: (cellKey: string) => void;
  onChangeValue: (cellKey: string, val: string) => void;
  onUpdateEntry: (updater: (prev: SubFormEntryState) => SubFormEntryState) => void;
}

export function InspectionFormSheet({
  doc,
  subForm,
  entry,
  onToggleCheck,
  onChangeValue,
  onUpdateEntry,
}: InspectionFormSheetProps) {
  const subFormKey = `${doc.id}:${subForm.id}`;
  const density = subForm.density ?? 'normal';
  const isTight = density === 'tight';
  const isCompact = density === 'compact';

  const cellPadClass = isTight
    ? 'px-2.5 py-1.5 text-xs'
    : isCompact
      ? 'px-3 py-2 text-[13px]'
      : 'px-3.5 py-2.5 text-sm';

  const headerPadClass = isTight
    ? 'px-2.5 py-2 text-xs'
    : isCompact
      ? 'px-3 py-2.5 text-[13px]'
      : 'px-3.5 py-3 text-sm';

  return (
    <PrintSheetLayout
      testId={`form-sheet-${subFormKey}`}
      title={doc.title}
      frequencySubtitle={subForm.frequencyLabel}
      iconId={doc.iconId}
      density={density}
      bannerNote={subForm.bannerNote}
      footer={
        <footer className="grid grid-cols-3 gap-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-[var(--print-border)] bg-[var(--print-surface)] px-3 py-2">
            <span className="shrink-0 text-xs font-bold text-[var(--print-ink)]">שם:</span>
            <input
              type="text"
              aria-label="שם"
              value={entry.performerName}
              onChange={(e) =>
                onUpdateEntry((prev) => ({ ...prev, performerName: e.target.value }))
              }
              placeholder="שם המבצע"
              className="w-full border-b border-dashed border-[var(--print-border)] bg-transparent pb-0.5 text-xs text-[var(--print-ink)] placeholder:text-[var(--print-ink-muted)] focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-[var(--print-border)] bg-[var(--print-surface)] px-3 py-2">
            <span className="shrink-0 text-xs font-bold text-[var(--print-ink)]">תאריך:</span>
            <input
              type="date"
              aria-label="תאריך"
              value={entry.date}
              onChange={(e) => onUpdateEntry((prev) => ({ ...prev, date: e.target.value }))}
              className="mono-num w-full bg-transparent text-xs text-[var(--print-ink)] focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2 rounded-xl border border-[var(--print-border)] bg-[var(--print-surface)] px-3 py-2">
            <span className="shrink-0 text-xs font-bold text-[var(--print-ink)]">חתימה:</span>
            <input
              type="text"
              aria-label="חתימה"
              value={entry.signature}
              onChange={(e) =>
                onUpdateEntry((prev) => ({ ...prev, signature: e.target.value }))
              }
              placeholder="חתימה"
              className="w-full border-b border-dashed border-[var(--print-border)] bg-transparent pb-0.5 text-xs text-[var(--print-ink)] placeholder:text-[var(--print-ink-muted)] focus:outline-none"
            />
          </div>
        </footer>
      }
    >
      {subForm.kitchenSections ? (
        <div className="mb-5 space-y-3.5">
          {subForm.kitchenSections.map((section, sIdx) => (
            <div
              key={section.title}
              className="overflow-hidden rounded-xl border border-[var(--print-border)]"
            >
              <div className="bg-[var(--print-header)] px-3.5 py-2 text-sm font-bold text-white">
                {section.title}
              </div>
              <DataTable variant="print" wrapperClassName="border-0 rounded-none">
                <TableHead>
                  <tr className="border-b border-[var(--print-border)] text-xs font-bold">
                    {section.checks.map((chk, cIdx) => (
                      <TableHeaderCell
                        key={chk}
                        variant="print"
                        align="center"
                        className={`!bg-[var(--print-surface)] !text-[var(--print-ink)] px-2.5 py-2 ${
                          cIdx < section.checks.length - 1
                            ? '!border-l !border-[var(--print-border)]'
                            : '!border-l-0'
                        }`}
                      >
                        {chk}
                      </TableHeaderCell>
                    ))}
                  </tr>
                </TableHead>
                <tbody>
                  <TableRow variant="print">
                    {section.checks.map((chk, cIdx) => {
                      const cellKey = `k-${sIdx}-${cIdx}`;
                      return (
                        <TableCell
                          key={chk}
                          variant="print"
                          align="center"
                          className={`px-2.5 py-3 ${
                            cIdx < section.checks.length - 1
                              ? 'border-l border-[var(--print-border)]'
                              : '!border-l-0'
                          }`}
                        >
                          <input
                            type="checkbox"
                            aria-label={`${section.title} - ${chk}`}
                            checked={Boolean(entry.checks[cellKey])}
                            onChange={() => onToggleCheck(cellKey)}
                            className="form-checkbox"
                          />
                        </TableCell>
                      );
                    })}
                  </TableRow>
                </tbody>
              </DataTable>
            </div>
          ))}
        </div>
      ) : (
        <DataTable
          variant="print"
          wrapperClassName={isTight ? 'mb-2.5' : isCompact ? 'mb-3.5' : 'mb-5'}
        >
          <TableHead>
            <tr>
              {subForm.codeHeader && (
                <TableHeaderCell
                  variant="print"
                  align="center"
                  className={`w-24 whitespace-nowrap ${headerPadClass}`}
                >
                  {subForm.codeHeader}
                </TableHeaderCell>
              )}
              <TableHeaderCell
                variant="print"
                className={`whitespace-nowrap ${
                  subForm.codeHeader ? 'w-44' : 'w-40'
                } ${headerPadClass}`}
              >
                {subForm.locationHeader}
              </TableHeaderCell>
              {subForm.columns.map((col, colIdx) => (
                <TableHeaderCell
                  key={col.key}
                  variant="print"
                  align="center"
                  className={`leading-snug ${
                    colIdx === subForm.columns.length - 1 ? '!border-l-0' : ''
                  } ${headerPadClass}`}
                >
                  {col.label}
                </TableHeaderCell>
              ))}
            </tr>
          </TableHead>
          <tbody className="divide-y divide-[var(--print-border)]">
            {(subForm.rows ?? []).map((row, rowIdx) => (
              <TableRow key={row.id} variant="print" striped={rowIdx % 2 === 1}>
                {subForm.codeHeader && (
                  <TableCell
                    variant="print"
                    align="center"
                    mono
                    className={`whitespace-nowrap font-bold ${cellPadClass}`}
                  >
                    {row.code ?? ''}
                  </TableCell>
                )}
                <TableCell
                  variant="print"
                  className={`whitespace-nowrap font-semibold ${cellPadClass}`}
                >
                  {row.editableLocation ? (
                    <input
                      type="text"
                      aria-label={`מחלקה בשורה ${rowIdx + 1}`}
                      placeholder="שם מחלקה..."
                      value={entry.values[`loc:${row.id}`] ?? ''}
                      onChange={(e) => onChangeValue(`loc:${row.id}`, e.target.value)}
                      className="w-full border-b border-dashed border-[var(--print-border)] bg-transparent pb-0.5 text-xs font-semibold text-[var(--print-ink)] placeholder:text-[var(--print-ink-muted)] focus:border-[var(--print-ink-muted)] focus:outline-none"
                    />
                  ) : (
                    row.location
                  )}
                </TableCell>

                {subForm.columns.map((col, colIdx) => {
                  const cellKey = `${row.id}:${col.key}`;
                  const isLastCol = colIdx === subForm.columns.length - 1;
                  const borderOverride = isLastCol ? '!border-l-0' : '';

                  if (col.kind === 'date') {
                    return (
                      <TableCell
                        key={cellKey}
                        variant="print"
                        align="center"
                        className={`${borderOverride} ${cellPadClass}`}
                      >
                        <input
                          type="date"
                          aria-label={`${col.label} - ${row.code ?? row.location}`}
                          value={entry.values[cellKey] ?? ''}
                          onChange={(e) => onChangeValue(cellKey, e.target.value)}
                          className="mono-num mx-auto rounded-lg border border-[var(--print-border)] bg-white px-2.5 py-1 text-xs font-medium text-[var(--print-ink)] focus:border-[var(--print-ink-muted)] focus:outline-none"
                        />
                      </TableCell>
                    );
                  }

                  if (col.kind === 'dual-count') {
                    return (
                      <TableCell
                        key={cellKey}
                        variant="print"
                        align="center"
                        className={`whitespace-nowrap ${borderOverride} ${cellPadClass}`}
                      >
                        <div className="flex items-center justify-center gap-2 text-[11px] font-semibold text-[var(--print-ink)]">
                          <label className="inline-flex items-center gap-1">
                            <span>תקרתי:</span>
                            <input
                              type="text"
                              inputMode="numeric"
                              aria-label={`כמות תקרתי ${row.location}`}
                              value={entry.values[`${cellKey}:ceil`] ?? ''}
                              onChange={(e) => onChangeValue(`${cellKey}:ceil`, e.target.value)}
                              className="mono-num w-7 border-b border-[var(--print-ink-muted)] bg-transparent text-center text-xs font-bold text-[var(--print-ink)] focus:border-[var(--print-ink)] focus:outline-none"
                            />
                          </label>
                          <label className="inline-flex items-center gap-1">
                            <span>רצפתי:</span>
                            <input
                              type="text"
                              inputMode="numeric"
                              aria-label={`כמות רצפתי ${row.location}`}
                              value={entry.values[`${cellKey}:floor`] ?? ''}
                              onChange={(e) => onChangeValue(`${cellKey}:floor`, e.target.value)}
                              className="mono-num w-7 border-b border-[var(--print-ink-muted)] bg-transparent text-center text-xs font-bold text-[var(--print-ink)] focus:border-[var(--print-ink)] focus:outline-none"
                            />
                          </label>
                        </div>
                      </TableCell>
                    );
                  }

                  return (
                    <TableCell
                      key={cellKey}
                      variant="print"
                      align="center"
                      className={`${borderOverride} ${cellPadClass}`}
                    >
                      <input
                        type="checkbox"
                        aria-label={`${col.label} - ${row.code ?? row.location}`}
                        checked={Boolean(entry.checks[cellKey])}
                        onChange={() => onToggleCheck(cellKey)}
                        className={`form-checkbox ${
                          isTight || isCompact ? 'form-checkbox-compact' : ''
                        }`}
                      />
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </tbody>
        </DataTable>
      )}

      {/* Uniform Notes Box */}
      <div
        className={`rounded-xl border border-[var(--print-border)] bg-[var(--print-surface)] ${
          isTight ? 'mb-2.5 p-2.5' : isCompact ? 'mb-3 p-3' : 'mb-4 p-3.5'
        }`}
      >
        <label
          htmlFor={`notes-${subFormKey}`}
          className="mb-1.5 block text-xs font-bold text-[var(--print-ink)]"
        >
          הערות:
        </label>
        <textarea
          id={`notes-${subFormKey}`}
          rows={isTight ? 1 : 2}
          value={entry.notes}
          onChange={(e) => onUpdateEntry((prev) => ({ ...prev, notes: e.target.value }))}
          placeholder="הזן הערות כאן..."
          className="w-full resize-none rounded-lg border border-[var(--print-border)] bg-white px-3 py-2 text-xs text-[var(--print-ink)] placeholder:text-[var(--print-ink-muted)] focus:border-[var(--print-ink-muted)] focus:outline-none"
        />
      </div>
    </PrintSheetLayout>
  );
}
