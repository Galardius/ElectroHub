import {
  Building2,
  Cpu,
  FileText,
  Pencil,
  Trash2,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { EquipmentItem, MaintenanceRule } from '../../../types/electrohub';
import { HEBREW_MONTHS } from '../../../utils/scheduleEngine';
import { Button, FrequencyBadge, IconButton } from '../../ui';
import {
  ExpandedRowState,
  WEEK_META,
  ViewSpan,
  renderMixedText,
} from './scheduleHelpers';

interface ScheduleAccordionRowProps {
  expandedRow: ExpandedRowState;
  totalCols: number;
  viewSpan: ViewSpan;
  rules: MaintenanceRule[];
  equipment: EquipmentItem[];
  onDrillToMonth: (month: number) => void;
  onEditRule?: (rule: MaintenanceRule) => void;
  onDeleteRule?: (ruleId: string) => void;
  onOpenEquipment?: (equipmentId: string) => void;
  onOpenDocument?: (docId: string) => void;
  onClose: () => void;
}

export function ScheduleAccordionRow({
  expandedRow,
  totalCols,
  viewSpan,
  rules,
  equipment,
  onDrillToMonth,
  onEditRule,
  onDeleteRule,
  onOpenEquipment,
  onOpenDocument,
  onClose,
}: ScheduleAccordionRowProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const matchedEq = equipment.find((eq) => eq.scheduleSystem === expandedRow.system);

  return (
    <tr className="bg-[var(--surface-zebra)]">
      <td colSpan={totalCols} className="px-4 py-4 sm:px-5">
        <div className="animate-accordion-in space-y-2.5">
          {expandedRow.items.map((occ, idx) => {
            const matchedRule = rules.find((r) => r.id === occ.ruleId);
            const isConfirmingDelete = confirmDeleteId === occ.ruleId;

            return (
              <div
                key={occ.occurrenceKey}
                className="rounded-[var(--radius-card)] border border-theme bg-[var(--bg-secondary)] p-4 shadow-sm"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold txt-accent">
                      <Wrench className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        מפרט פעולות תחזוקה ובדיקה ({renderMixedText(occ.system)})
                      </span>
                      <FrequencyBadge frequency={occ.frequency} variant="vibrant" />
                      <span className="text-xs font-bold txt-secondary">
                        {viewSpan === 'quarter'
                          ? `${HEBREW_MONTHS[occ.month - 1]} · ${WEEK_META[occ.weekOfMonth].label}`
                          : HEBREW_MONTHS[occ.month - 1]}
                      </span>
                    </div>

                    <div className="text-sm font-bold txt-primary">
                      {renderMixedText(occ.title)}
                    </div>

                    <p className="text-xs leading-relaxed txt-secondary sm:text-sm">
                      {occ.notes ||
                        'ביקורת מונעת תקופתית בהתאם למפרט היצרן ונהלי היחידה לשירותים טכניים.'}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs">
                    <span className="control-radius inline-flex items-center gap-1.5 border border-theme bg-inner px-3 py-1.5 txt-secondary">
                      <UserCheck className="h-3.5 w-3.5 txt-accent" />
                      טכנאי אחראי: <strong className="txt-primary">{occ.responsible}</strong>
                    </span>

                    {occ.department && (
                      <span className="control-radius inline-flex items-center gap-1.5 border border-theme bg-inner px-3 py-1.5 txt-secondary">
                        <Building2 className="h-3.5 w-3.5 txt-accent" />
                        <strong className="txt-primary">{occ.department}</strong>
                      </span>
                    )}

                    {idx === 0 && (
                      <IconButton
                        size="md"
                        variant="ghost"
                        onClick={onClose}
                        aria-label="סגור פרטים"
                      >
                        <X className="h-4 w-4" />
                      </IconButton>
                    )}
                  </div>
                </div>

                {/* Quick Cross-Links + PIN-Protected Edit/Delete Actions */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-theme pt-2.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {matchedEq?.linkedDocId && onOpenDocument && (
                      <Button
                        variant="surface"
                        size="sm"
                        onClick={() => onOpenDocument(matchedEq.linkedDocId!)}
                      >
                        <FileText className="h-3.5 w-3.5 txt-accent" />
                        <span>טופס ביקורת (PDF)</span>
                      </Button>
                    )}
                    {matchedEq && onOpenEquipment && (
                      <Button
                        variant="surface"
                        size="sm"
                        onClick={() => onOpenEquipment(matchedEq.id)}
                      >
                        <Cpu className="h-3.5 w-3.5 txt-accent" />
                        <span>דף ציוד ומפרט</span>
                      </Button>
                    )}
                    {viewSpan !== 'month' && idx === 0 && (
                      <Button
                        variant="surface"
                        size="sm"
                        onClick={() => onDrillToMonth(occ.month)}
                        className="txt-accent"
                      >
                        פתח את {HEBREW_MONTHS[occ.month - 1]}
                      </Button>
                    )}
                  </div>

                  {matchedRule && (onEditRule || onDeleteRule) && (
                    <div className="flex items-center gap-1.5">
                      {onEditRule && (
                        <Button
                          variant="surface"
                          size="sm"
                          onClick={() => onEditRule(matchedRule)}
                        >
                          <Pencil className="h-3.5 w-3.5 txt-accent" />
                          <span>ערוך</span>
                        </Button>
                      )}
                      {onDeleteRule &&
                        (isConfirmingDelete ? (
                          <div className="flex items-center gap-1.5">
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => {
                                onDeleteRule(matchedRule.id);
                                setConfirmDeleteId(null);
                              }}
                            >
                              אשר מחיקה
                            </Button>
                            <Button
                              variant="surface"
                              size="sm"
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              ביטול
                            </Button>
                          </div>
                        ) : (
                          <IconButton
                            size="md"
                            variant="danger"
                            onClick={() => setConfirmDeleteId(matchedRule.id)}
                            aria-label={`מחק טיפול ${matchedRule.title}`}
                            title="מחק כלל טיפול (מוגן PIN)"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </IconButton>
                        ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </td>
    </tr>
  );
}
