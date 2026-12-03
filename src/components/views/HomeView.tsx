import { ArrowUpLeft, SlidersHorizontal } from 'lucide-react';
import { useMemo } from 'react';
import { FREQUENCY_META } from '../../data/maintenance';
import { INTERACTIVE_MODULES } from '../../data/modules';
import {
  ElectroHubDataStore,
  HomeModuleConfig,
  InteractiveModuleId,
  NavSectionId,
} from '../../types/electrohub';
import { HEBREW_MONTHS, getMonthScheduleSummary } from '../../utils/scheduleEngine';
import { ElectricPulseLine } from '../effects/ElectricPulseLine';
import {
  EmptyState,
  FrequencyBadge,
  PageHeader,
  SectionHeader,
  StatusPill,
  SurfaceCard,
} from '../ui';

interface HomeViewProps {
  data: ElectroHubDataStore;
  onNavigate: (section: NavSectionId) => void;
  onOpenModule: (moduleId: InteractiveModuleId) => void;
  onOpenSettings: () => void;
}

export function HomeView({
  data,
  onNavigate,
  onOpenModule,
  onOpenSettings,
}: HomeViewProps) {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const currentMonthLabel = HEBREW_MONTHS[currentMonth - 1];

  const monthSummary = useMemo(
    () =>
      getMonthScheduleSummary(
        data.maintenanceRules,
        data.completedOccurrences,
        currentYear,
        currentMonth
      ),
    [data.maintenanceRules, data.completedOccurrences, currentYear, currentMonth]
  );

  const visibleModules = data.homeModules.filter((m) => m.visible);

  const handleModuleClick = (mod: HomeModuleConfig) => {
    if (mod.interactiveModuleId) {
      onOpenModule(mod.interactiveModuleId);
    } else if (mod.targetSection) {
      onNavigate(mod.targetSection);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="מבט כללי"
        subtitle={
          <>
            {currentMonthLabel} <span className="mono-num">{currentYear}</span>
          </>
        }
      />

      <ElectricPulseLine />

      {/* Current Month Treatments */}
      <SurfaceCard as="section" className="space-y-4">
        <SectionHeader
          title={`טיפולי חודש ${currentMonthLabel}`}
          meta={
            <StatusPill tone="neutral" className="rounded-full">
              <span className="mono-num font-bold txt-primary">{monthSummary.total}</span> טיפולים
            </StatusPill>
          }
          action={
            <button
              type="button"
              onClick={() => onNavigate('schedule')}
              className="flex items-center gap-1.5 text-xs font-bold txt-accent hover:underline cursor-pointer"
            >
              <span>ללוח הטיפולים המלא</span>
              <ArrowUpLeft className="h-3.5 w-3.5" />
            </button>
          }
        />

        {monthSummary.occurrences.length === 0 ? (
          <EmptyState bare message="אין טיפולים מתוזמנים לחודש זה." />
        ) : (
          <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-2">
            {monthSummary.occurrences.map((occ) => {
              const meta = FREQUENCY_META[occ.frequency];
              return (
                <div
                  key={occ.occurrenceKey}
                  className="control-radius flex items-center justify-between gap-3 border border-theme border-r-[3px] bg-inner px-3.5 py-3 transition-colors hover:bg-[var(--surface-hover)]"
                  style={{ borderRightColor: meta.colorHex }}
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: meta.colorHex }}
                      />
                      <span className="font-bold txt-secondary">{occ.system}</span>
                    </div>
                    <div className="truncate text-sm font-bold txt-primary">{occ.title}</div>
                  </div>

                  <div className="flex shrink-0 items-center text-left">
                    <FrequencyBadge frequency={occ.frequency} variant="subtle" />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SurfaceCard>

      {/* Primary Shortcuts Grid */}
      <SurfaceCard as="section" className="space-y-3">
        <SectionHeader
          title="גישה מהירה"
          action={
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex items-center gap-1.5 text-xs font-bold txt-accent hover:underline cursor-pointer"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>התאמת מודולים</span>
            </button>
          }
        />

        {visibleModules.length === 0 ? (
          <EmptyState bare message="כל מודולי מסך הבית מוסתרים. ניתן להפעילם מפאנל ההגדרות." />
        ) : (
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {visibleModules.map((mod) => (
              <button
                key={mod.id}
                type="button"
                onClick={() => handleModuleClick(mod)}
                className="control-radius group flex items-start justify-between gap-3 border border-theme bg-inner px-4 py-3.5 text-right transition-colors hover:border-[var(--accent)] cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-bold txt-primary transition-colors group-hover:txt-accent">
                    {mod.title}
                  </div>
                </div>
                <ArrowUpLeft className="mt-0.5 h-4 w-4 shrink-0 txt-muted transition-transform duration-200 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 group-hover:txt-accent" />
              </button>
            ))}
          </div>
        )}
      </SurfaceCard>

      {/* Interactive Modules */}
      <SurfaceCard as="section" className="space-y-3">
        <SectionHeader
          title="מודולי הדגמה אינטראקטיביים"
          action={
            <button
              type="button"
              onClick={() => onNavigate('equipment')}
              className="flex items-center gap-1.5 text-xs font-bold txt-accent hover:underline cursor-pointer"
            >
              <span>לכל הציוד</span>
            </button>
          }
        />

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {INTERACTIVE_MODULES.map((mod) => (
            <button
              key={mod.id}
              type="button"
              onClick={() => onOpenModule(mod.id)}
              className="control-radius group flex items-center justify-between gap-3 border border-theme bg-inner px-3.5 py-3 text-right transition-colors hover:border-[var(--accent)] cursor-pointer"
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-bold txt-primary transition-colors group-hover:txt-accent">
                  {mod.title}
                </div>
                <div className="mt-0.5 truncate text-xs txt-muted">{mod.department}</div>
              </div>
              <ArrowUpLeft className="h-4 w-4 shrink-0 txt-muted transition-transform group-hover:-translate-x-0.5 group-hover:-translate-y-0.5 group-hover:txt-accent" />
            </button>
          ))}
        </div>
      </SurfaceCard>
    </div>
  );
}
