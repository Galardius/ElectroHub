import { Check } from 'lucide-react';
import { CSSProperties, ReactNode } from 'react';
import { FREQUENCY_META } from '../../data/maintenance';
import { MaintenanceFrequency } from '../../types/electrohub';

export const VIBRANT_FREQUENCY_STYLES: Record<
  MaintenanceFrequency,
  {
    pillClass: string;
    glow: string;
    dotColor: string;
    badgeClass: string;
    cssVar: string;
    rgbVar: string;
  }
> = {
  monthly: {
    pillClass: 'border-transparent px-2 py-0.5',
    glow: 'rgba(var(--freq-monthly-rgb), 0.45)',
    dotColor: 'var(--freq-monthly)',
    badgeClass: 'badge-monthly',
    cssVar: 'var(--freq-monthly)',
    rgbVar: 'var(--freq-monthly-rgb)',
  },
  quarterly: {
    pillClass: 'text-slate-950 px-2.5 py-0.5',
    glow: 'rgba(var(--freq-quarterly-rgb), 0.58)',
    dotColor: 'var(--freq-quarterly)',
    badgeClass: 'badge-quarterly',
    cssVar: 'var(--freq-quarterly)',
    rgbVar: 'var(--freq-quarterly-rgb)',
  },
  annual: {
    pillClass: 'text-white px-2.5 py-0.5',
    glow: 'rgba(var(--freq-annual-rgb), 0.58)',
    dotColor: 'var(--freq-annual)',
    badgeClass: 'badge-annual',
    cssVar: 'var(--freq-annual)',
    rgbVar: 'var(--freq-annual-rgb)',
  },
  external: {
    pillClass: 'text-white px-2.5 py-0.5',
    glow: 'rgba(var(--freq-external-rgb), 0.6)',
    dotColor: 'var(--freq-external)',
    badgeClass: 'badge-external',
    cssVar: 'var(--freq-external)',
    rgbVar: 'var(--freq-external-rgb)',
  },
};

export interface FrequencyBadgeProps {
  frequency: MaintenanceFrequency;
  variant?: 'subtle' | 'vibrant' | 'dot' | 'square' | 'rect';
  size?: 'sm' | 'md';
  label?: string;
  pulseDot?: boolean;
  done?: boolean;
  className?: string;
}

export function FrequencyBadge({
  frequency,
  variant = 'subtle',
  size = 'md',
  label,
  pulseDot = false,
  done = false,
  className = '',
}: FrequencyBadgeProps) {
  const meta = FREQUENCY_META[frequency];
  const vibrant = VIBRANT_FREQUENCY_STYLES[frequency];
  const displayLabel = label ?? meta.shortLabel;

  if (variant === 'square') {
    return (
      <span
        title={done ? `${displayLabel} (הושלם ✓)` : displayLabel}
        className={`maint-badge ${size === 'sm' ? 'maint-badge-sm' : ''} ${
          done ? 'badge-monthly' : vibrant.badgeClass
        } ${pulseDot ? 'animate-pulse' : ''} ${className}`}
      />
    );
  }

  if (variant === 'rect') {
    const textTone =
      done || frequency !== 'quarterly' ? 'text-white' : 'text-slate-950';
    return (
      <span
        className={`maint-badge-rect ${done ? 'badge-monthly' : vibrant.badgeClass} ${textTone} ${className}`}
      >
        {done ? (
          <Check className="h-3 w-3 shrink-0 stroke-[3]" />
        ) : pulseDot ? (
          <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-90 animate-pulse" />
        ) : null}
        <span className={done ? 'line-through opacity-90' : ''}>{displayLabel}</span>
      </span>
    );
  }

  if (variant === 'dot') {
    return (
      <span className={`inline-flex items-center gap-1.5 font-bold ${className}`}>
        <span
          className={`h-2 w-2 shrink-0 rounded-full ${pulseDot ? 'animate-pulse' : ''}`}
          style={{ backgroundColor: vibrant.cssVar }}
        />
        <span style={{ color: vibrant.cssVar }}>{displayLabel}</span>
      </span>
    );
  }

  if (variant === 'vibrant') {
    const vibrantStyle: CSSProperties = done
      ? {}
      : frequency === 'monthly'
        ? {
            backgroundColor: `rgba(${vibrant.rgbVar}, 0.14)`,
            color: vibrant.cssVar,
          }
        : {
            backgroundColor: vibrant.cssVar,
            borderColor: `rgba(${vibrant.rgbVar}, 0.55)`,
            boxShadow: `0 2px 8px -2px rgba(${vibrant.rgbVar}, 0.45)`,
          };

    return (
      <span
        style={vibrantStyle}
        className={`inline-flex w-fit items-center gap-1 rounded-full border text-[11px] font-extrabold whitespace-nowrap ${
          done
            ? 'bg-emerald-500 text-white border-emerald-400/50 px-2.5 py-0.5 shadow-[0_2px_10px_rgba(16,185,129,0.5)]'
            : vibrant.pillClass
        } ${className}`}
      >
        {done ? (
          <Check className="h-3 w-3 stroke-[3]" />
        ) : frequency === 'monthly' ? (
          <span
            className={`h-1.5 w-1.5 rounded-full ${pulseDot ? 'animate-pulse' : ''}`}
            style={{ backgroundColor: vibrant.cssVar }}
          />
        ) : null}
        <span>{done ? 'הושלם' : displayLabel}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-theme bg-inner px-3 py-1 text-xs font-bold ${className}`}
    >
      <span
        className={`h-2 w-2 shrink-0 rounded-full ${pulseDot ? 'animate-pulse' : ''}`}
        style={{ backgroundColor: vibrant.cssVar }}
      />
      <span style={{ color: vibrant.cssVar }}>{displayLabel}</span>
    </span>
  );
}

export type StatusTone = 'accent' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

const TONE_CLASSES: Record<StatusTone, string> = {
  accent: 'border-[var(--accent)]/35 bg-[rgba(var(--accent-rgb),0.12)] txt-accent',
  success:
    'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  warning: 'border-amber-500/35 bg-amber-500/12 text-amber-700 dark:text-amber-400',
  danger: 'border-red-500/35 bg-red-500/12 text-red-600 dark:text-red-400',
  info: 'border-sky-500/35 bg-sky-500/12 text-sky-600 dark:text-sky-400',
  neutral: 'border-theme bg-inner txt-secondary',
};

export interface StatusPillProps {
  tone?: StatusTone;
  children: ReactNode;
  className?: string;
}

export function StatusPill({
  tone = 'neutral',
  children,
  className = '',
}: StatusPillProps) {
  return (
    <span
      className={`control-radius inline-flex items-center gap-1.5 border px-2.5 py-1 text-xs font-bold whitespace-nowrap ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
