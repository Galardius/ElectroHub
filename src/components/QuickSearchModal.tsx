import { CornerDownLeft, Mic, MicOff, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { DOCUMENT_TEMPLATES } from '../data/documents';
import { ElectroHubDataStore } from '../types/electrohub';
import { SearchResultItem, searchSite } from '../utils/searchEngine';
import { useVoiceSearch } from '../utils/useVoiceSearch';
import { EmptyState, IconButton, ModalShell } from './ui';

interface QuickSearchModalProps {
  open: boolean;
  initialQuery?: string;
  data: ElectroHubDataStore;
  onClose: () => void;
  onSelectResult: (item: SearchResultItem) => void;
}

export function QuickSearchModal({
  open,
  initialQuery = '',
  data,
  onClose,
  onSelectResult,
}: QuickSearchModalProps) {
  const [query, setQuery] = useState(initialQuery);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const focusTimerRef = useRef<number | null>(null);

  const { isListening, error: voiceError, toggleListening, stopListening } = useVoiceSearch(
    (transcript) => {
      setQuery(transcript);
    }
  );

  const results = useMemo(
    () => searchSite(query, data, DOCUMENT_TEMPLATES),
    [query, data]
  );

  useEffect(() => {
    if (open) {
      setQuery(initialQuery);
      setActiveIndex(0);
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
      }
      focusTimerRef.current = window.setTimeout(() => {
        inputRef.current?.focus();
        focusTimerRef.current = null;
      }, 20);
    } else {
      stopListening();
    }
    return () => {
      if (focusTimerRef.current !== null) {
        window.clearTimeout(focusTimerRef.current);
        focusTimerRef.current = null;
      }
    };
  }, [open, initialQuery, stopListening]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        results.length > 0 ? (prev - 1 + results.length) % results.length : 0
      );
    } else if (e.key === 'Enter' && results[activeIndex]) {
      e.preventDefault();
      onSelectResult(results[activeIndex]);
      onClose();
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      ariaLabel="חיפוש מהיר באתר"
      maxWidthClass="max-w-2xl"
      alignTop
    >
      <div className="flex items-center gap-2.5 border-b border-theme px-4 py-3.5">
        <Search className="h-5 w-5 shrink-0 txt-accent" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            isListening
              ? 'מאזין... דבר עכשיו'
              : 'חיפוש ציוד, תקלה, טיפול, ספק או מסמך...'
          }
          aria-label="שדה חיפוש מהיר"
          className="w-full bg-transparent text-sm txt-primary placeholder:txt-muted focus:outline-none"
        />

        <button
          type="button"
          onClick={toggleListening}
          aria-label={isListening ? 'עצור הקלטה קולית' : 'חיפוש קולי'}
          title={isListening ? 'עצור הקלטה' : 'חיפוש קולי (הקלטה)'}
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all cursor-pointer ${
            isListening
              ? 'bg-[var(--accent)] text-white shadow-[0_0_12px_rgba(var(--accent-rgb),0.7)] animate-pulse'
              : 'btn-surface txt-secondary hover:txt-accent'
          }`}
        >
          {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>

        <IconButton onClick={onClose} aria-label="סגור חיפוש">
          <X className="h-4 w-4" />
        </IconButton>
      </div>

      {voiceError && (
        <div className="border-b border-theme bg-inner px-4 py-1.5 text-xs font-medium txt-accent">
          {voiceError}
        </div>
      )}

      <div className="max-h-[60vh] overflow-y-auto p-2">
        {results.length === 0 ? (
          <EmptyState bare message={`לא נמצאו תוצאות עבור "${query}"`} />
        ) : (
          <div className="flex flex-col gap-1">
            {results.map((item, idx) => {
              const selected = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    onSelectResult(item);
                    onClose();
                  }}
                  className={`control-radius flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-right transition-colors cursor-pointer ${
                    selected ? 'bg-[rgba(var(--accent-rgb),0.14)]' : 'hover:bg-inner'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 text-xs txt-muted">
                      <span className="font-bold txt-accent">{item.typeLabel}</span>
                      {item.code && (item.type === 'fault' || item.type === 'contact') && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="mono-num font-bold txt-primary">{item.code}</span>
                        </>
                      )}
                    </div>
                    <div className="truncate text-sm font-bold txt-primary">{item.title}</div>
                    <div className="truncate text-xs txt-secondary">{item.subtitle}</div>
                  </div>
                  <CornerDownLeft
                    className={`h-4 w-4 shrink-0 ${selected ? 'txt-accent' : 'txt-muted'}`}
                  />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </ModalShell>
  );
}
