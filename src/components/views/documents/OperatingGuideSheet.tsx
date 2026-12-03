import { DocumentTemplate } from '../../../types/electrohub';
import { PrintSheetLayout } from './PrintSheetLayout';

interface OperatingGuideSheetProps {
  doc: DocumentTemplate;
}

export function OperatingGuideSheet({ doc }: OperatingGuideSheetProps) {
  return (
    <PrintSheetLayout
      title={doc.title}
      frequencySubtitle="מדריך תפעול שוטף"
      iconId={doc.iconId}
      density="normal"
    >
      <ol className="mb-5 space-y-2.5">
        {(doc.guideSteps ?? []).map((step) => (
          <li
            key={step.number}
            className="flex items-start gap-3.5 rounded-xl border border-[var(--print-border)] bg-[var(--print-surface)] px-4 py-3"
          >
            <span
              className="mono-num flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black text-white"
              style={{ backgroundColor: 'var(--accent, #ff5a00)' }}
            >
              {step.number}
            </span>
            <div className="pt-0.5 text-sm font-semibold leading-relaxed text-[var(--print-ink)]">
              {step.text}
            </div>
          </li>
        ))}
      </ol>

      {doc.guideNote && (
        <div className="rounded-xl border border-[var(--print-border)] bg-[var(--print-surface)] p-4 text-xs font-semibold leading-relaxed text-[var(--print-ink)]">
          <span className="font-black text-[var(--print-ink)]">הערות: </span>
          {doc.guideNote}
        </div>
      )}
    </PrintSheetLayout>
  );
}
