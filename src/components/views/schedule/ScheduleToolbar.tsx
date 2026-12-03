import {
  Calendar,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Grid3X3,
} from 'lucide-react';
import { IconButton } from '../../ui';
import { ViewSpan } from './scheduleHelpers';

interface ScheduleToolbarProps {
  viewSpan: ViewSpan;
  year: number;
  onChangeViewSpan: (span: ViewSpan) => void;
  onStepPeriod: (delta: -1 | 1) => void;
}

const VIEW_TABS: {
  id: ViewSpan;
  label: string;
  icon: typeof Calendar;
}[] = [
  { id: 'month', label: 'חודשי', icon: Calendar },
  { id: 'quarter', label: 'רבעוני', icon: CalendarDays },
  { id: 'year', label: 'שנתי', icon: Grid3X3 },
];

export function ScheduleToolbar({
  viewSpan,
  year,
  onChangeViewSpan,
  onStepPeriod,
}: ScheduleToolbarProps) {
  const prevLabel =
    viewSpan === 'month' ? 'חודש קודם' : viewSpan === 'quarter' ? 'רבעון קודם' : 'שנה קודמת';
  const nextLabel =
    viewSpan === 'month' ? 'חודש הבא' : viewSpan === 'quarter' ? 'רבעון הבא' : 'שנה הבאה';

  return (
    <section aria-label="בקרת שנה ותצוגה" className="mx-auto w-full max-w-[560px]">
      {/* ROW 1: White Glass Bar (matching TopBar .glass-bar) with ONLY Year + Side Arrows */}
      <div className="glass-bar relative z-20 flex min-h-[62px] w-full items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
        <IconButton
          size="md"
          variant="surface"
          onClick={() => onStepPeriod(-1)}
          aria-label={prevLabel}
          title={prevLabel}
          className="h-9 w-9"
        >
          <ChevronRight className="h-4.5 w-4.5" />
        </IconButton>

        <span className="mono-num text-2xl font-black tracking-tight txt-primary sm:text-3xl">
          {year}
        </span>

        <IconButton
          size="md"
          variant="surface"
          onClick={() => onStepPeriod(1)}
          aria-label={nextLabel}
          title={nextLabel}
          className="h-9 w-9"
        >
          <ChevronLeft className="h-4.5 w-4.5" />
        </IconButton>
      </div>

      {/* ROW 2: 3 Docked Pull-Down Tabs (matching TopBar .docked-nav-tab) */}
      <div
        role="group"
        aria-label="בחירת טווח תצוגה"
        className="relative z-10 mx-auto -mt-[1px] grid w-full max-w-[440px] grid-cols-3 items-start gap-1.5 px-3"
      >
        {VIEW_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = viewSpan === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeViewSpan(tab.id)}
              aria-pressed={isActive}
              data-active={isActive ? 'true' : 'false'}
              className="docked-nav-tab cursor-pointer text-xs font-bold sm:text-[13px]"
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
