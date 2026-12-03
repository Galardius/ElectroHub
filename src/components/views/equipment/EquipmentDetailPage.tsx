import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Cpu,
  FileText,
  Info,
  MapPin,
  Play,
  Wrench,
} from 'lucide-react';
import {
  EquipmentItem,
  InteractiveModuleId,
  MaintenanceRule,
} from '../../../types/electrohub';
import { HEBREW_MONTHS } from '../../../utils/scheduleEngine';
import {
  Button,
  DataTable,
  EmptyState,
  FrequencyBadge,
  SectionHeader,
  StatusPill,
  SurfaceCard,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '../../ui';

interface EquipmentDetailPageProps {
  item: EquipmentItem;
  linkedRules: MaintenanceRule[];
  onBack: () => void;
  onOpenModule: (moduleId: InteractiveModuleId) => void;
  onOpenDocument: (docId: string) => void;
}

export function EquipmentDetailPage({
  item,
  linkedRules,
  onBack,
  onOpenModule,
  onOpenDocument,
}: EquipmentDetailPageProps) {
  return (
    <div data-testid="equipment-detail-page" className="animate-view-enter space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <Button variant="surface" onClick={onBack}>
          <ArrowRight className="h-4 w-4 txt-accent" />
          <span>חזרה לכל הציוד והמערכות</span>
        </Button>

        <StatusPill tone="neutral" className="rounded-full px-3">
          {item.category}
        </StatusPill>
      </div>

      {/* Hero Glass Card */}
      <SurfaceCard as="section" className="p-5 sm:p-7">
        <div className="flex flex-col items-center gap-6 md:flex-row md:items-start">
          {item.iconPath && (
            <div className="flex shrink-0 items-center justify-center">
              <img
                src={item.iconPath}
                alt={item.name}
                className="h-36 w-36 object-contain drop-shadow-sm sm:h-44 sm:w-44"
              />
            </div>
          )}

          <div className="min-w-0 flex-1 space-y-3 text-center md:text-right">
            <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start">
              <FrequencyBadge
                frequency={item.maintenanceFrequency}
                variant="subtle"
                label={item.frequencyLabel}
              />
              <span className="text-xs font-semibold txt-muted">
                יצרן / ספק: <strong className="txt-primary">{item.manufacturer}</strong>
              </span>
            </div>

            <h1 className="text-2xl font-black tracking-tight txt-primary sm:text-3xl">
              {item.name}
            </h1>

            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs txt-secondary md:justify-start">
              <span className="inline-flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5 txt-accent" />
                <span>{item.department}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 txt-muted">
                <MapPin className="h-3.5 w-3.5" />
                <span>{item.location}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2 md:justify-start">
              <Button variant="primary" onClick={() => onOpenModule(item.moduleId)}>
                <Play className="h-4 w-4" />
                <span>הפעל מודול אינטראקטיבי</span>
              </Button>

              {item.linkedDocId && (
                <Button variant="surface" onClick={() => onOpenDocument(item.linkedDocId!)}>
                  <FileText className="h-4 w-4 txt-accent" />
                  <span>טופס ביקורת להדפסה (PDF)</span>
                </Button>
              )}
            </div>
          </div>
        </div>
      </SurfaceCard>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          <SurfaceCard as="section" className="space-y-4">
            <SectionHeader
              title="הסבר טכני ותפקיד המערכת"
              icon={<Info className="h-4 w-4 txt-accent" />}
            />
            <p className="text-sm leading-relaxed txt-secondary">
              {item.description ||
                `${item.name} — מערכת טכנית פעילה במסגרת יחידת אלקטרו-מכניקה.`}
            </p>

            {item.maintenanceSummary && (
              <div className="control-radius border border-theme bg-inner p-3.5">
                <div className="mb-1 flex items-center gap-1.5 text-xs font-bold txt-primary">
                  <Wrench className="h-3.5 w-3.5 txt-accent" />
                  <span>דגשי אחזקה ותחזוקה מונעת</span>
                </div>
                <p className="text-xs leading-relaxed txt-secondary">{item.maintenanceSummary}</p>
              </div>
            )}
          </SurfaceCard>

          {item.units && item.units.length > 0 && (
            <SurfaceCard
              as="section"
              padding="none"
              className="overflow-hidden border-[var(--border-strong)]"
            >
              <SectionHeader
                title="פירוט יחידות ומספרים סידוריים"
                meta={
                  <span className="mono-num text-xs font-bold txt-muted">
                    {item.units.length} רשומות
                  </span>
                }
                className="px-5 pt-4 pb-3"
              />
              <DataTable tableClassName="text-xs">
                <TableHead>
                  <tr className="border-b border-theme">
                    <TableHeaderCell className="px-4 py-2.5">יחידה / מערכת</TableHeaderCell>
                    <TableHeaderCell className="px-4 py-2.5">מיקום</TableHeaderCell>
                    <TableHeaderCell className="px-4 py-2.5">נפח / קיבולת</TableHeaderCell>
                    <TableHeaderCell className="px-4 py-2.5">מס׳ סידורי / שירות</TableHeaderCell>
                  </tr>
                </TableHead>
                <tbody className="divide-y divide-[var(--border-subtle)]">
                  {item.units.map((u, idx) => (
                    <TableRow key={`${u.name}-${idx}`} interactive>
                      <TableCell className="px-4 py-2.5 font-bold txt-primary">
                        {u.name}
                      </TableCell>
                      <TableCell className="px-4 py-2.5 txt-secondary">{u.location}</TableCell>
                      <TableCell mono className="px-4 py-2.5 font-semibold txt-accent">
                        {u.capacity ?? '—'}
                      </TableCell>
                      <TableCell mono className="px-4 py-2.5 font-bold txt-primary">
                        {u.serialNumber ?? '—'}
                      </TableCell>
                    </TableRow>
                  ))}
                </tbody>
              </DataTable>
            </SurfaceCard>
          )}
        </div>

        <div className="space-y-5 lg:col-span-5">
          <SurfaceCard as="section" className="space-y-3.5">
            <SectionHeader title="נתונים ומפרט טכני" />
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="control-radius border border-theme bg-inner p-3">
                <div className="text-[11px] txt-muted">מזהה מערכת / סידורי ראשי</div>
                <div className="mono-num mt-1 font-bold txt-primary">{item.serialNumber}</div>
              </div>
              {item.specs.map((spec) => (
                <div key={spec.label} className="control-radius border border-theme bg-inner p-3">
                  <div className="text-[11px] txt-muted">{spec.label}</div>
                  <div className={`mt-1 font-bold txt-primary ${spec.isNumeric ? 'mono-num' : ''}`}>
                    {spec.value}
                  </div>
                </div>
              ))}
            </div>
          </SurfaceCard>

          <SurfaceCard as="section" className="space-y-3">
            <SectionHeader
              title="שגרת טיפולים בלוח השנתי"
              icon={<CalendarClock className="h-4 w-4 txt-accent" />}
              meta={
                <span className="mono-num text-xs font-bold txt-muted">
                  {linkedRules.length}
                </span>
              }
            />

            {linkedRules.length === 0 ? (
              <EmptyState bare message="אין כללי טיפול מקושרים במערכת זו." />
            ) : (
              <div className="space-y-2.5">
                {linkedRules.map((rule) => {
                  const monthNames = rule.months.map((m) => HEBREW_MONTHS[m - 1]).join(', ');
                  return (
                    <div
                      key={rule.id}
                      className="control-radius border border-theme bg-inner p-3 text-xs"
                    >
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <FrequencyBadge
                          frequency={rule.frequency}
                          variant="dot"
                          label={rule.title}
                        />
                        <span className="mono-num text-[11px] txt-muted">
                          שבוע {rule.weekOfMonth}
                        </span>
                      </div>
                      <div className="text-[11px] txt-secondary">
                        <span className="txt-muted">חודשים: </span>
                        {monthNames}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 text-[11px] txt-muted">
                        <CheckCircle2 className="h-3 w-3 shrink-0" />
                        <span>{rule.responsible}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </SurfaceCard>
        </div>
      </div>
    </div>
  );
}
