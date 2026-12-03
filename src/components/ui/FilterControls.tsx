import { Search, X } from 'lucide-react';

export interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel: string;
  className?: string;
}

export function SearchInput({
  value,
  onChange,
  placeholder = 'חיפוש...',
  ariaLabel,
  className = '',
}: SearchInputProps) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 txt-muted" />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        className="control-radius h-9 w-full border border-theme bg-inner pr-9 pl-8 text-xs txt-primary placeholder:txt-muted outline-none transition-colors focus:border-[var(--accent)] focus:bg-[var(--bg-secondary)]"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="נקה חיפוש"
          className="absolute left-2 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full txt-muted transition-colors hover:bg-[var(--surface-hover)] hover:txt-primary cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export interface FilterChipOption {
  id: string;
  label: string;
  count?: number;
}

export interface FilterChipBarProps {
  options: FilterChipOption[];
  activeId: string;
  onChange: (id: string) => void;
  size?: 'sm' | 'md';
  className?: string;
}

export function FilterChipBar({
  options,
  activeId,
  onChange,
  size = 'sm',
  className = '',
}: FilterChipBarProps) {
  const padClass = size === 'md' ? 'px-3.5 py-2 text-xs' : 'px-3 py-1.5 text-xs';

  return (
    <div className={`flex flex-wrap items-center gap-1.5 ${className}`}>
      {options.map((opt) => {
        const isActive = opt.id === activeId;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => onChange(opt.id)}
            aria-pressed={isActive}
            className={`inline-flex items-center gap-1.5 font-bold whitespace-nowrap transition-all cursor-pointer ${padClass} ${
              isActive ? 'btn-racing' : 'btn-surface txt-secondary hover:txt-primary'
            }`}
          >
            <span>{opt.label}</span>
            {opt.count !== undefined && (
              <span className="mono-num text-[11px] opacity-85">({opt.count})</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
