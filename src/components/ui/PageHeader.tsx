import { ReactNode } from 'react';

export interface PageHeaderProps {
  title: string;
  count?: number | string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  bottomBar?: ReactNode;
  divider?: boolean;
  className?: string;
}

export function PageHeader({
  title,
  count,
  subtitle,
  actions,
  bottomBar,
  divider = false,
  className = '',
}: PageHeaderProps) {
  return (
    <header className={`space-y-4 pt-1 ${className}`}>
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-baseline gap-3">
          <h1 className="text-2xl font-black tracking-tight txt-primary sm:text-3xl">{title}</h1>
          {count !== undefined && (
            <span className="mono-num text-xs font-bold txt-muted">{count}</span>
          )}
          {subtitle && <div className="text-sm font-semibold txt-muted">{subtitle}</div>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>

      {bottomBar && (
        <div className={divider ? 'border-b border-theme pb-4' : ''}>{bottomBar}</div>
      )}
    </header>
  );
}

export interface SectionHeaderProps {
  title: string;
  icon?: ReactNode;
  meta?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function SectionHeader({
  title,
  icon,
  meta,
  action,
  className = '',
}: SectionHeaderProps) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 border-b border-theme pb-2.5 ${className}`}
    >
      <div className="flex items-center gap-2.5">
        {icon}
        <h2 className="text-base font-bold txt-primary">{title}</h2>
        {meta}
      </div>
      {action}
    </div>
  );
}
