import { ChevronDown, ChevronUp } from 'lucide-react';
import { FormEvent, useEffect, useState } from 'react';
import { EQUIPMENT_SCHEDULE_ORDER, FREQUENCY_META } from '../../../data/maintenance';
import { MaintenanceFrequency, MaintenanceRule } from '../../../types/electrohub';
import { HEBREW_MONTHS } from '../../../utils/scheduleEngine';
import {
  Button,
  FormField,
  FrequencyBadge,
  ModalShell,
  SelectInput,
  TextAreaInput,
  TextInput,
} from '../../ui';
import { FREQUENCIES, HEBREW_MONTHS_SHORT, QuickAddTarget, WEEK_META } from './scheduleHelpers';

interface ScheduleRuleModalProps {
  open: boolean;
  initialTarget: QuickAddTarget | null;
  editingRule: MaintenanceRule | null;
  systems: string[];
  systemDepartmentMap: Map<string, string>;
  onSave: (rule: MaintenanceRule, isEdit: boolean) => void;
  onClose: () => void;
}

function getDefaultMonths(freq: MaintenanceFrequency, anchorMonth: number): number[] {
  if (freq === 'monthly') return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
  if (freq === 'quarterly') {
    const offset = (anchorMonth - 1) % 3;
    return [offset + 1, offset + 4, offset + 7, offset + 10];
  }
  return [anchorMonth];
}

export function ScheduleRuleModal({
  open,
  initialTarget,
  editingRule,
  systems,
  systemDepartmentMap,
  onSave,
  onClose,
}: ScheduleRuleModalProps) {
  const isEdit = Boolean(editingRule);
  const availableSystems = systems.length > 0 ? systems : [...EQUIPMENT_SCHEDULE_ORDER];

  const [system, setSystem] = useState(availableSystems[0]);
  const [title, setTitle] = useState('');
  const [frequency, setFrequency] = useState<MaintenanceFrequency>('monthly');
  const [weekOfMonth, setWeekOfMonth] = useState<1 | 2 | 3 | 4>(1);
  const [months, setMonths] = useState<number[]>([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  const [responsible, setResponsible] = useState('צוות אלקטרו-מכניקה');
  const [notes, setNotes] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingRule) {
      setSystem(editingRule.system);
      setTitle(editingRule.title);
      setFrequency(editingRule.frequency);
      setWeekOfMonth(editingRule.weekOfMonth);
      setMonths(editingRule.months);
      setResponsible(editingRule.responsible);
      setNotes(editingRule.notes ?? '');
      setShowAdvanced(true);
    } else if (initialTarget) {
      setSystem(initialTarget.system);
      setTitle('');
      setFrequency('monthly');
      setWeekOfMonth(initialTarget.weekOfMonth);
      setMonths(getDefaultMonths('monthly', initialTarget.month));
      setResponsible('צוות אלקטרו-מכניקה');
      setNotes('');
      setShowAdvanced(false);
    }
  }, [open, editingRule, initialTarget]);

  const handleFreqChange = (nextFreq: MaintenanceFrequency) => {
    setFrequency(nextFreq);
    if (!isEdit) {
      const anchor = initialTarget?.month ?? (months[0] || 1);
      setMonths(getDefaultMonths(nextFreq, anchor));
    }
  };

  const toggleMonth = (m: number) => {
    setMonths((prev) => {
      if (prev.includes(m)) {
        return prev.length > 1 ? prev.filter((x) => x !== m) : prev;
      }
      return [...prev, m].sort((a, b) => a - b);
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const rule: MaintenanceRule = editingRule
      ? {
          ...editingRule,
          system,
          department: systemDepartmentMap.get(system) ?? editingRule.department,
          title: title.trim(),
          frequency,
          weekOfMonth,
          months: months.length > 0 ? months : [1],
          responsible: responsible.trim() || 'צוות אלקטרו-מכניקה',
          notes: notes.trim() || undefined,
        }
      : {
          id: `pm-custom-${Date.now()}`,
          code: `PM-${Math.floor(100 + Math.random() * 900)}`,
          title: title.trim(),
          system,
          department: systemDepartmentMap.get(system) ?? 'כלל בית החולים',
          frequency,
          weekOfMonth,
          months: months.length > 0 ? months : [initialTarget?.month ?? 1],
          responsible: responsible.trim() || 'צוות אלקטרו-מכניקה',
          notes: notes.trim() || undefined,
        };

    onSave(rule, isEdit);
    onClose();
  };

  const subtitleText = editingRule
    ? `${editingRule.system} · ${editingRule.code}`
    : initialTarget
      ? `${initialTarget.system} · ${HEBREW_MONTHS[initialTarget.month - 1]}`
      : 'הגדרת טיפול חדש';

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      ariaLabel={isEdit ? 'עריכת טיפול מחזורי' : 'הוספת טיפול'}
      title={isEdit ? 'עריכת טיפול מחזורי' : 'הוספת טיפול'}
      subtitle={subtitleText}
      maxWidthClass={isEdit || showAdvanced ? 'max-w-lg' : 'max-w-sm'}
    >
      <form onSubmit={handleSubmit} className="space-y-3.5 overflow-y-auto p-4 sm:p-5">
        {/* 1. Treatment Name */}
        <FormField label="שם הטיפול *">
          <TextInput
            required
            autoFocus
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="לדוגמה: ולידציה / בדיקת שסתום ביטחון"
          />
        </FormField>

        {/* 2. Treatment Type / Frequency (with live rounded-square swatches) */}
        <FormField label="סוג טיפול">
          <div className="grid grid-cols-2 gap-1.5">
            {FREQUENCIES.map((f) => {
              const selected = frequency === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => handleFreqChange(f)}
                  className={`flex items-center gap-2 px-2.5 py-2 text-xs font-bold transition-all cursor-pointer ${
                    selected ? 'btn-racing' : 'btn-surface txt-secondary hover:txt-primary'
                  }`}
                >
                  <FrequencyBadge frequency={f} variant="square" size="sm" />
                  <span>{FREQUENCY_META[f].shortLabel}</span>
                </button>
              );
            })}
          </div>
        </FormField>

        {/* 3. Week of Month */}
        <FormField
          label={
            initialTarget && !isEdit
              ? `שבוע בחודש ${HEBREW_MONTHS[initialTarget.month - 1]}`
              : 'שבוע בחודש'
          }
        >
          <div className="grid grid-cols-4 gap-1.5">
            {([1, 2, 3, 4] as const).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setWeekOfMonth(w)}
                className={`py-2 text-xs font-bold transition-all cursor-pointer ${
                  weekOfMonth === w ? 'btn-racing' : 'btn-surface txt-secondary hover:txt-primary'
                }`}
              >
                {WEEK_META[w].label}
              </button>
            ))}
          </div>
        </FormField>

        {/* Optional advanced fields toggle for Quick-Add (always open when editing) */}
        {!isEdit && (
          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            className="flex items-center gap-1 text-xs font-bold txt-muted transition-colors hover:txt-accent cursor-pointer"
          >
            {showAdvanced ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
            <span>{showAdvanced ? 'הסתר אפשרויות נוספות' : 'אפשרויות נוספות (אחראי, חודשים, הערות)'}</span>
          </button>
        )}

        {(isEdit || showAdvanced) && (
          <div className="space-y-3 border-t border-theme pt-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FormField label="מערכת / ציוד">
                <SelectInput value={system} onChange={(e) => setSystem(e.target.value)}>
                  {availableSystems.map((sys) => (
                    <option key={sys} value={sys}>
                      {sys}
                    </option>
                  ))}
                </SelectInput>
              </FormField>

              <FormField label="טכנאי / גורם אחראי">
                <TextInput
                  type="text"
                  value={responsible}
                  onChange={(e) => setResponsible(e.target.value)}
                />
              </FormField>
            </div>

            <FormField label="חודשי ביצוע בשנה">
              <div className="grid grid-cols-6 gap-1.5">
                {HEBREW_MONTHS_SHORT.map((lbl, idx) => {
                  const mNum = idx + 1;
                  const selected = months.includes(mNum);
                  return (
                    <button
                      key={mNum}
                      type="button"
                      onClick={() => toggleMonth(mNum)}
                      className={`py-1.5 text-[11px] font-bold transition-all cursor-pointer ${
                        selected ? 'btn-racing' : 'btn-surface txt-secondary'
                      }`}
                    >
                      {lbl}
                    </button>
                  );
                })}
              </div>
            </FormField>

            <FormField label="הוראות בדיקה (אופציונלי)">
              <TextAreaInput
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="פירוט פעולות נדרשות..."
              />
            </FormField>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button variant="surface" onClick={onClose}>
            ביטול
          </Button>
          <Button variant="primary" type="submit">
            {isEdit ? 'שמור שינויים' : 'הוסף ללוח'}
          </Button>
        </div>
      </form>
    </ModalShell>
  );
}
