import { HTMLAttributes, ReactNode } from 'react';

export interface SurfaceCardProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'article';
  highlighted?: boolean;
  padding?: 'none' | 'sm' | 'md';
  children: ReactNode;
}

const PADDING_MAP = {
  none: '',
  sm: 'p-3.5 sm:p-4',
  md: 'p-4 sm:p-5',
};

export function SurfaceCard({
  as: Tag = 'div',
  highlighted = false,
  padding = 'md',
  className = '',
  children,
  ...rest
}: SurfaceCardProps) {
  return (
    <Tag
      className={`glass-card ${PADDING_MAP[padding]} ${
        highlighted ? 'electric-highlight' : ''
      } ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export interface EmptyStateProps {
  message: string;
  bare?: boolean;
  className?: string;
}

export function EmptyState({ message, bare = false, className = '' }: EmptyStateProps) {
  if (bare) {
    return (
      <div className={`py-10 text-center text-sm font-semibold txt-muted ${className}`}>
        {message}
      </div>
    );
  }
  return (
    <div className={`glass-card p-10 text-center text-sm txt-secondary ${className}`}>
      {message}
    </div>
  );
}

export interface TelemetryItem {
  label: string;
  value: ReactNode;
  mono?: boolean;
  valueClassName?: string;
}

export interface TelemetryStripProps {
  items: TelemetryItem[];
  columnsClassName?: string;
  className?: string;
}

export function TelemetryStrip({
  items,
  columnsClassName = 'grid-cols-2 sm:grid-cols-3',
  className = '',
}: TelemetryStripProps) {
  return (
    <div className={`grid gap-4 border-y border-theme py-3 ${columnsClassName} ${className}`}>
      {items.map((item) => (
        <div key={item.label}>
          <div className="text-[11px] txt-muted">{item.label}</div>
          <div
            className={`mt-0.5 text-base font-bold sm:text-lg ${
              item.mono !== false ? 'mono-num' : ''
            } ${item.valueClassName ?? 'txt-primary'}`}
          >
            {item.value}
          </div>
        </div>
      ))}
    </div>
  );
}
