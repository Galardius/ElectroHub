import {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
  forwardRef,
} from 'react';

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  className?: string;
  children: ReactNode;
}

export function FormField({ label, htmlFor, className = '', children }: FormFieldProps) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-bold txt-primary">
        {label}
      </label>
      {children}
    </div>
  );
}

const BASE_FIELD_CLASS =
  'control-radius w-full border border-theme bg-inner px-3 text-xs sm:text-sm txt-primary placeholder:txt-muted outline-none transition-colors focus:border-[var(--accent)] focus:bg-[var(--bg-secondary)]';

export const TextInput = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & { compact?: boolean }
>(function TextInput({ compact = false, className = '', ...rest }, ref) {
  return (
    <input
      ref={ref}
      className={`${BASE_FIELD_CLASS} ${compact ? 'h-9' : 'h-10'} ${className}`}
      {...rest}
    />
  );
});

export function SelectInput({
  compact = false,
  className = '',
  children,
  ...rest
}: SelectHTMLAttributes<HTMLSelectElement> & { compact?: boolean }) {
  return (
    <select
      className={`${BASE_FIELD_CLASS} ${compact ? 'h-9' : 'h-10'} ${className}`}
      {...rest}
    >
      {children}
    </select>
  );
}

export function TextAreaInput({
  className = '',
  ...rest
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`${BASE_FIELD_CLASS} py-2 ${className}`} {...rest} />;
}
