import { AlertTriangle, MoonStar, ShieldAlert, Wrench } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { FaultItem } from '../../types/electrohub';
import {
  EmptyState,
  FilterChipBar,
  PageHeader,
  SearchInput,
  StatusPill,
  StatusTone,
  SurfaceCard,
} from '../ui';

interface FaultsViewProps {
  faults: FaultItem[];
  highlightedId?: string | null;
}

const SEVERITY_META: Record<FaultItem['severity'], { label: string; tone: StatusTone }> = {
  high: { label: 'קריטית', tone: 'danger' },
  medium: { label: 'בינונית', tone: 'warning' },
  low: { label: 'נמוכה', tone: 'info' },
};

export function FaultsView({ faults, highlightedId }: FaultsViewProps) {
  const [query, setQuery] = useState('');
  const [systemFilter, setSystemFilter] = useState('all');

  useEffect(() => {
    if (!highlightedId) return;
    setQuery('');
    setSystemFilter('all');
    const timer = window.setTimeout(() => {
      const el = document.querySelector(`[data-fault-id="${highlightedId}"]`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 260);
    return () => window.clearTimeout(timer);
  }, [highlightedId]);

  const systems = useMemo(
    () => Array.from(new Set(faults.map((f) => f.system))),
    [faults]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return faults.filter((f) => {
      if (systemFilter !== 'all' && f.system !== systemFilter) return false;
      if (!q) return true;
      return [
        f.code,
        f.title,
        f.system,
        f.equipmentRef,
        f.symptom,
        ...f.onCallDuty.safeActions,
        ...f.onCallDuty.cautions,
        ...f.electroMechTeam.diagnostics,
        ...f.electroMechTeam.repairSteps,
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [faults, query, systemFilter]);

  const filterOptions = [
    { id: 'all', label: 'הכל', count: faults.length },
    ...systems.map((sys) => ({ id: sys, label: sys })),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="תקלות ופתרונות"
        count={filtered.length}
        actions={
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="חיפוש קוד (F2082 / ALARM 61), מיקום או ציוד..."
            ariaLabel="חיפוש תקלות ופתרונות"
            className="w-full lg:w-80"
          />
        }
        bottomBar={
          <FilterChipBar
            options={filterOptions}
            activeId={systemFilter}
            onChange={setSystemFilter}
          />
        }
        divider
      />

      {filtered.length === 0 ? (
        <EmptyState message="לא נמצאו תקלות התואמות לחיפוש הנוכחי." />
      ) : (
        <div className="space-y-4">
          {filtered.map((flt) => {
            const sev = SEVERITY_META[flt.severity];
            const isHighlighted = highlightedId === flt.id;

            return (
              <SurfaceCard
                key={flt.id}
                as="article"
                highlighted={isHighlighted}
                data-fault-id={flt.id}
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-theme pb-3.5">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {flt.code && flt.code !== 'ללא קוד' && (
                        <>
                          <span className="mono-num font-bold txt-accent">{flt.code}</span>
                          <span aria-hidden="true" className="txt-muted">·</span>
                        </>
                      )}
                      <span className="font-bold txt-primary">{flt.equipmentRef}</span>
                      <span aria-hidden="true" className="txt-muted">·</span>
                      <span className="font-medium txt-muted">{flt.system}</span>
                    </div>
                    <h2 className="text-base font-bold txt-primary sm:text-lg">{flt.title}</h2>
                    <p className="text-xs txt-secondary">{flt.symptom}</p>
                  </div>

                  <StatusPill tone={sev.tone}>
                    <AlertTriangle className="h-3.5 w-3.5" />
                    <span>{sev.label}</span>
                  </StatusPill>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-2">
                  {/* On-Call Duty */}
                  <div className="space-y-3.5">
                    <div className="flex items-center gap-2 text-xs font-bold tracking-wide text-amber-600 dark:text-amber-400">
                      <MoonStar className="h-4 w-4 shrink-0" />
                      <h3>תורן ערב / לילה</h3>
                    </div>

                    <ol className="list-decimal space-y-1.5 pr-4 text-xs leading-relaxed txt-secondary">
                      {flt.onCallDuty.safeActions.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>

                    <div className="border-r-2 border-red-500/70 pr-3">
                      <div className="mb-1 flex items-center gap-1.5 text-xs font-bold text-red-600 dark:text-red-400">
                        <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                        <span>זהירות ובטיחות</span>
                      </div>
                      <ul className="list-disc space-y-1 pr-4 text-xs leading-relaxed txt-primary">
                        {flt.onCallDuty.cautions.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Electro-Mechanics Team */}
                  <div className="space-y-3.5 border-t border-theme pt-4 lg:border-t-0 lg:border-r lg:pt-0 lg:pr-6">
                    <div className="flex items-center gap-2 text-xs font-bold tracking-wide txt-accent">
                      <Wrench className="h-4 w-4 shrink-0" />
                      <h3>צוות אלקטרו-מכניקה</h3>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold txt-muted">אבחון</div>
                      <ul className="list-disc space-y-1.5 pr-4 text-xs leading-relaxed txt-secondary">
                        {flt.electroMechTeam.diagnostics.map((d, i) => (
                          <li key={i}>{d}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold txt-muted">טיפול ואימות</div>
                      <ol className="list-decimal space-y-1.5 pr-4 text-xs leading-relaxed txt-secondary">
                        {flt.electroMechTeam.repairSteps.map((s, i) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ol>
                    </div>

                    {flt.electroMechTeam.partsRequired &&
                      flt.electroMechTeam.partsRequired.length > 0 && (
                        <div className="border-t border-theme pt-2.5 text-xs txt-muted">
                          <span className="font-bold txt-secondary">חלפים: </span>
                          {flt.electroMechTeam.partsRequired.map((part, idx) => (
                            <span key={part} className="txt-primary">
                              {idx > 0 && <span className="txt-muted"> · </span>}
                              {part
                                .split(/([A-Z0-9]+-[A-Z0-9-]+|[A-Z]\d+\/\d+|\d+kHz)/g)
                                .map((seg, sIdx) =>
                                  /^([A-Z0-9]+-[A-Z0-9-]+|[A-Z]\d+\/\d+|\d+kHz)$/.test(seg) ? (
                                    <span key={sIdx} className="mono-num font-bold txt-accent">
                                      {seg}
                                    </span>
                                  ) : (
                                    <span key={sIdx}>{seg}</span>
                                  )
                                )}
                            </span>
                          ))}
                        </div>
                      )}
                  </div>
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
