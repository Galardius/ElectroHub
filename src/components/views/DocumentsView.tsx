import { Download, Eraser, FileText, Printer } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { DOCUMENT_TEMPLATES } from '../../data/documents';
import { DocumentTemplate, InspectionSubForm, MaintenanceRule } from '../../types/electrohub';
import { projectSchedule } from '../../utils/scheduleEngine';
import { Button, FilterChipBar, PageHeader, SelectInput, SurfaceCard } from '../ui';
import { AnnualScheduleSheet } from './documents/AnnualScheduleSheet';
import { InspectionFormSheet, SubFormEntryState } from './documents/InspectionFormSheet';
import { OperatingGuideSheet } from './documents/OperatingGuideSheet';

interface DocumentsViewProps {
  rules: MaintenanceRule[];
  initialDocId?: string | null;
}

function createEmptyEntry(todayIso: string): SubFormEntryState {
  return {
    checks: {},
    values: {},
    notes: '',
    performerName: '',
    date: todayIso,
    signature: '',
  };
}

export function DocumentsView({ rules, initialDocId }: DocumentsViewProps) {
  const todayIso = useMemo(() => new Date().toISOString().split('T')[0], []);
  const [selectedDocId, setSelectedDocId] = useState<string>(
    initialDocId || DOCUMENT_TEMPLATES[0].id
  );
  const [selectedSubTab, setSelectedSubTab] = useState<string>('first');
  const [printYear, setPrintYear] = useState<number>(new Date().getFullYear());
  const [entriesByKey, setEntriesByKey] = useState<Record<string, SubFormEntryState>>({});
  const [clearFeedback, setClearFeedback] = useState(false);
  const printTimerRef = useRef<number | null>(null);
  const clearTimerRef = useRef<number | null>(null);

  const activeDoc: DocumentTemplate =
    DOCUMENT_TEMPLATES.find((d) => d.id === selectedDocId) ?? DOCUMENT_TEMPLATES[0];

  useEffect(() => {
    if (initialDocId && DOCUMENT_TEMPLATES.some((d) => d.id === initialDocId)) {
      setSelectedDocId(initialDocId);
    }
  }, [initialDocId]);

  useEffect(() => {
    if (activeDoc.type === 'inspection-form' && activeDoc.subForms?.length) {
      setSelectedSubTab(activeDoc.subForms[0].id);
    } else {
      setSelectedSubTab('first');
    }
  }, [activeDoc.id, activeDoc.type, activeDoc.subForms]);

  useEffect(() => {
    return () => {
      if (printTimerRef.current !== null) {
        window.clearTimeout(printTimerRef.current);
      }
      if (clearTimerRef.current !== null) {
        window.clearTimeout(clearTimerRef.current);
      }
    };
  }, []);

  const visibleSubForms: InspectionSubForm[] = useMemo(() => {
    if (activeDoc.type !== 'inspection-form' || !activeDoc.subForms?.length) {
      return [];
    }
    if (selectedSubTab === 'all') {
      return activeDoc.subForms;
    }
    const found = activeDoc.subForms.find((sf) => sf.id === selectedSubTab);
    return found ? [found] : [activeDoc.subForms[0]];
  }, [activeDoc, selectedSubTab]);

  const annualItems = useMemo(
    () => projectSchedule(rules, { year: printYear, quarter: 'all', frequency: 'all' }),
    [rules, printYear]
  );

  const getEntry = (subFormKey: string): SubFormEntryState =>
    entriesByKey[subFormKey] ?? createEmptyEntry(todayIso);

  const updateEntry = (
    subFormKey: string,
    updater: (prev: SubFormEntryState) => SubFormEntryState
  ) => {
    setEntriesByKey((prev) => {
      const current = prev[subFormKey] ?? createEmptyEntry(todayIso);
      return {
        ...prev,
        [subFormKey]: updater(current),
      };
    });
  };

  const handleToggleCheck = (subFormKey: string, cellKey: string) => {
    updateEntry(subFormKey, (prev) => ({
      ...prev,
      checks: {
        ...prev.checks,
        [cellKey]: !prev.checks[cellKey],
      },
    }));
  };

  const handleChangeValue = (subFormKey: string, cellKey: string, val: string) => {
    updateEntry(subFormKey, (prev) => ({
      ...prev,
      values: {
        ...prev.values,
        [cellKey]: val,
      },
    }));
  };

  const handleClearActiveForm = () => {
    if (activeDoc.type !== 'inspection-form' || !activeDoc.subForms) return;
    setEntriesByKey((prev) => {
      const next = { ...prev };
      for (const sf of visibleSubForms) {
        next[`${activeDoc.id}:${sf.id}`] = createEmptyEntry(todayIso);
      }
      return next;
    });
    setClearFeedback(true);
    if (clearTimerRef.current !== null) {
      window.clearTimeout(clearTimerRef.current);
    }
    clearTimerRef.current = window.setTimeout(() => {
      setClearFeedback(false);
      clearTimerRef.current = null;
    }, 1600);
  };

  const handleMobileDownload = (doc: DocumentTemplate) => {
    setSelectedDocId(doc.id);
    if (doc.type === 'inspection-form' && doc.subForms?.length) {
      setSelectedSubTab(doc.subForms.length > 1 ? 'all' : doc.subForms[0].id);
    }
    if (printTimerRef.current !== null) {
      window.clearTimeout(printTimerRef.current);
    }
    printTimerRef.current = window.setTimeout(() => {
      window.print();
    }, 90);
  };

  const subFormTabOptions =
    activeDoc.type === 'inspection-form' && activeDoc.subForms && activeDoc.subForms.length > 1
      ? [
          ...activeDoc.subForms.map((sf) => ({ id: sf.id, label: sf.frequencyLabel })),
          { id: 'all', label: 'הצג הכל (להדפסה מלאה)' },
        ]
      : [];

  return (
    <div className="space-y-6">
      <div className="no-print">
        <PageHeader
          title="מסמכים וטפסי ביקורת"
          count={DOCUMENT_TEMPLATES.length}
          actions={
            <div className="hidden items-center gap-2 lg:flex">
              {activeDoc.type === 'annual-schedule' && (
                <div className="flex items-center gap-2 text-xs">
                  <label htmlFor="print-year-select" className="txt-secondary">
                    שנה:
                  </label>
                  <SelectInput
                    compact
                    id="print-year-select"
                    value={printYear}
                    onChange={(e) => setPrintYear(Number(e.target.value))}
                    className="mono-num w-24 font-bold"
                  >
                    {[printYear - 1, printYear, printYear + 1, printYear + 2].map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </SelectInput>
                </div>
              )}

              {activeDoc.type === 'inspection-form' && (
                <Button variant="danger" onClick={handleClearActiveForm}>
                  <Eraser className="h-3.5 w-3.5" />
                  <span>{clearFeedback ? 'הטופס נוקה' : 'נקה טופס'}</span>
                </Button>
              )}

              <Button variant="primary" onClick={() => window.print()}>
                <Printer className="h-4 w-4" />
                <span>שמור / הדפס כ-PDF</span>
              </Button>
            </div>
          }
        />
      </div>

      {/* MOBILE VIEW (< lg) */}
      <section data-testid="documents-mobile-list" className="no-print space-y-2.5 lg:hidden">
        {DOCUMENT_TEMPLATES.map((doc) => {
          const isSelected = doc.id === activeDoc.id;
          const freqHint =
            doc.subForms && doc.subForms.length > 0
              ? doc.subForms.map((s) => s.frequencyLabel).join(' / ')
              : doc.category;

          return (
            <SurfaceCard
              key={doc.id}
              padding="none"
              className={`flex items-center justify-between gap-3 px-4 py-3.5 transition-all ${
                isSelected ? 'border-[var(--accent)]' : ''
              }`}
            >
              <button
                type="button"
                onClick={() => setSelectedDocId(doc.id)}
                className="min-w-0 flex-1 text-right focus:outline-none cursor-pointer"
              >
                <div className="text-sm font-bold txt-primary">{doc.title}</div>
                <div className="mt-0.5 text-xs font-medium txt-muted">{freqHint}</div>
              </button>

              <button
                type="button"
                onClick={() => handleMobileDownload(doc)}
                aria-label={`הורד או הדפס ${doc.title}`}
                className="btn-racing flex h-10 w-10 shrink-0 items-center justify-center cursor-pointer"
              >
                <Download className="h-4 w-4" />
              </button>
            </SurfaceCard>
          );
        })}
      </section>

      {/* DESKTOP SPLIT LAYOUT */}
      <div className="hidden lg:grid lg:grid-cols-[290px_minmax(0,1fr)] lg:items-start lg:gap-6 print:block">
        <aside
          data-testid="documents-sidebar-list"
          className="no-print glass-card sticky top-36 flex flex-col gap-1 p-3"
        >
          <div className="mb-1.5 flex items-center gap-2 border-b border-theme px-2 pb-2.5 text-xs font-bold txt-secondary">
            <FileText className="h-3.5 w-3.5 txt-accent" />
            <span>רשימת טפסים ומסמכים</span>
          </div>

          {DOCUMENT_TEMPLATES.map((doc) => {
            const isSelected = doc.id === activeDoc.id;
            const freqSummary =
              doc.subForms && doc.subForms.length > 0
                ? doc.subForms.map((s) => s.frequencyLabel).join(' · ')
                : doc.category;

            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => setSelectedDocId(doc.id)}
                className={`control-radius flex w-full items-center justify-between gap-2 px-3 py-2.5 text-right transition-all cursor-pointer ${
                  isSelected
                    ? 'btn-racing shadow-sm'
                    : 'text-right txt-primary hover:bg-[var(--surface-hover)]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold">{doc.shortTitle}</div>
                  <div
                    className={`truncate text-[11px] ${
                      isSelected ? 'text-white/85' : 'txt-muted'
                    }`}
                  >
                    {freqSummary}
                  </div>
                </div>
              </button>
            );
          })}
        </aside>

        <div className="min-w-0 space-y-4 print:space-y-0">
          {subFormTabOptions.length > 0 && (
            <SurfaceCard
              padding="none"
              className="no-print flex flex-wrap items-center justify-between gap-3 px-4 py-3"
            >
              <span className="text-xs font-bold txt-secondary">בחר תדירות לתצוגה:</span>
              <FilterChipBar
                options={subFormTabOptions}
                activeId={selectedSubTab}
                onChange={setSelectedSubTab}
              />
            </SurfaceCard>
          )}

          <div className="a4-preview-scale flex flex-col items-center space-y-6 print:block print:space-y-0">
            {activeDoc.type === 'inspection-form' &&
              visibleSubForms.map((subForm) => {
                const subFormKey = `${activeDoc.id}:${subForm.id}`;
                return (
                  <InspectionFormSheet
                    key={subFormKey}
                    doc={activeDoc}
                    subForm={subForm}
                    entry={getEntry(subFormKey)}
                    onToggleCheck={(cellKey) => handleToggleCheck(subFormKey, cellKey)}
                    onChangeValue={(cellKey, val) => handleChangeValue(subFormKey, cellKey, val)}
                    onUpdateEntry={(updater) => updateEntry(subFormKey, updater)}
                  />
                );
              })}

            {activeDoc.type === 'guide' && <OperatingGuideSheet doc={activeDoc} />}

            {activeDoc.type === 'annual-schedule' && (
              <AnnualScheduleSheet
                doc={activeDoc}
                rules={rules}
                annualItems={annualItems}
                printYear={printYear}
                todayIso={todayIso}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
