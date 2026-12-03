import { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from 'react';

export type TableVariant = 'app' | 'print';

export interface DataTableProps {
  variant?: TableVariant;
  testId?: string;
  tableClassName?: string;
  wrapperClassName?: string;
  children: ReactNode;
}

export function DataTable({
  variant = 'app',
  testId,
  tableClassName = '',
  wrapperClassName = '',
  children,
}: DataTableProps) {
  const defaultWrapper =
    variant === 'print'
      ? 'overflow-x-auto rounded-xl border border-[var(--print-border)]'
      : 'overflow-x-auto';

  return (
    <div className={`${defaultWrapper} ${wrapperClassName}`}>
      <table
        data-testid={testId}
        className={`w-full border-collapse text-right ${tableClassName}`}
      >
        {children}
      </table>
    </div>
  );
}

export function TableHead({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return <thead className={className}>{children}</thead>;
}

export interface TableHeaderCellProps extends ThHTMLAttributes<HTMLTableCellElement> {
  variant?: TableVariant;
  stickyRight?: boolean;
  highlighted?: boolean;
  align?: 'right' | 'center';
  children?: ReactNode;
}

export function TableHeaderCell({
  variant = 'app',
  stickyRight = false,
  highlighted = false,
  align = 'right',
  className = '',
  children,
  ...rest
}: TableHeaderCellProps) {
  const alignClass = align === 'center' ? 'text-center' : 'text-right';

  if (variant === 'print') {
    return (
      <th
        className={`bg-[var(--print-header)] font-bold text-white border-l border-[var(--print-border)]/30 ${alignClass} ${className}`}
        {...rest}
      >
        {children}
      </th>
    );
  }

  const baseApp = stickyRight
    ? 'sticky right-0 z-20 bg-[var(--bg-secondary)]/95 backdrop-blur-md text-xs font-extrabold tracking-wide txt-secondary'
    : `text-xs font-extrabold tracking-wide txt-secondary ${
        highlighted ? 'bg-[rgba(var(--accent-rgb),0.09)]' : 'bg-[var(--surface-hover)]'
      }`;

  return (
    <th className={`${baseApp} ${alignClass} ${className}`} {...rest}>
      {children}
    </th>
  );
}

export interface TableRowProps extends HTMLAttributes<HTMLTableRowElement> {
  variant?: TableVariant;
  striped?: boolean;
  interactive?: boolean;
  children: ReactNode;
}

export function TableRow({
  variant = 'app',
  striped = false,
  interactive = false,
  className = '',
  children,
  ...rest
}: TableRowProps) {
  const variantClass =
    variant === 'print'
      ? striped
        ? 'bg-[var(--print-surface)]'
        : 'bg-white'
      : `transition-colors ${interactive ? 'cursor-pointer hover:bg-[var(--surface-hover)]/45' : ''}`;

  return (
    <tr className={`${variantClass} ${className}`} {...rest}>
      {children}
    </tr>
  );
}

export interface TableCellProps extends TdHTMLAttributes<HTMLTableCellElement> {
  variant?: TableVariant;
  align?: 'right' | 'center';
  mono?: boolean;
  children?: ReactNode;
}

export function TableCell({
  variant = 'app',
  align = 'right',
  mono = false,
  className = '',
  children,
  ...rest
}: TableCellProps) {
  const alignClass = align === 'center' ? 'text-center' : 'text-right';
  const monoClass = mono ? 'mono-num' : '';

  if (variant === 'print') {
    return (
      <td
        className={`border-l border-[var(--print-border)] text-[var(--print-ink)] ${alignClass} ${monoClass} ${className}`}
        {...rest}
      >
        {children}
      </td>
    );
  }

  return (
    <td className={`${alignClass} ${monoClass} ${className}`} {...rest}>
      {children}
    </td>
  );
}
