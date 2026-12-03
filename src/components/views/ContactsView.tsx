import { Check, Copy, MessageCircle, Phone } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ContactItem } from '../../types/electrohub';
import { Button, EmptyState, FilterChipBar, PageHeader, SearchInput, SurfaceCard } from '../ui';

interface ContactsViewProps {
  contacts: ContactItem[];
  highlightedId?: string | null;
}

export function ContactsView({ contacts, highlightedId }: ContactsViewProps) {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!highlightedId) return;
    setQuery('');
    setCategoryFilter('all');
    const timer = window.setTimeout(() => {
      const el = document.querySelector(`[data-contact-id="${highlightedId}"]`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 260);
    return () => window.clearTimeout(timer);
  }, [highlightedId]);

  const categories = useMemo(
    () => Array.from(new Set(contacts.map((c) => c.category))),
    [contacts]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return contacts.filter((c) => {
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (!q) return true;
      return [c.name, c.company, c.role, c.category, c.phone, c.equipmentCovered]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [contacts, query, categoryFilter]);

  const handleCopy = async (contact: ContactItem) => {
    try {
      await navigator.clipboard.writeText(contact.phone);
    } catch {
      // Clipboard fallback ignored gracefully in non-secure contexts
    }
    setCopiedId(contact.id);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedId((prev) => (prev === contact.id ? null : prev));
      copyTimerRef.current = null;
    }, 1800);
  };

  const filterOptions = [
    { id: 'all', label: 'הכל', count: contacts.length },
    ...categories.map((cat) => ({ id: cat, label: cat })),
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="אנשי קשר"
        count={filtered.length}
        actions={
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder="ספק, תחום או מספר טלפון..."
            ariaLabel="חיפוש אנשי קשר"
            className="w-full lg:w-72"
          />
        }
        bottomBar={
          <FilterChipBar
            options={filterOptions}
            activeId={categoryFilter}
            onChange={setCategoryFilter}
          />
        }
        divider
      />

      {filtered.length === 0 ? (
        <EmptyState message="לא נמצאו אנשי קשר התואמים לחיפוש הנוכחי." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((contact) => {
            const isCopied = copiedId === contact.id;
            const isHighlighted = highlightedId === contact.id;
            const cleanTel = contact.phone.replace(/[^0-9+*#]/g, '');

            return (
              <SurfaceCard
                key={contact.id}
                as="article"
                padding="sm"
                highlighted={isHighlighted}
                data-contact-id={contact.id}
                className="flex flex-col justify-between gap-3.5"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs txt-muted">
                    <span className="font-bold txt-accent">{contact.category}</span>
                  </div>

                  <div>
                    <h2 className="text-base font-bold txt-primary sm:text-lg">{contact.name}</h2>
                    <div className="text-xs txt-secondary">{contact.company}</div>
                  </div>

                  <div className="space-y-1.5 border-t border-theme pt-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="txt-muted">טלפון</span>
                      <span className="mono-num text-sm font-bold txt-primary">
                        {contact.phone}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="txt-muted">זמינות</span>
                      <span className="txt-secondary">{contact.availability}</span>
                    </div>
                    <div className="pt-0.5 text-xs txt-secondary">
                      <span className="txt-muted">כיסוי: </span>
                      {contact.equipmentCovered}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-theme pt-3">
                  <a
                    href={`tel:${cleanTel}`}
                    className="btn-racing flex flex-1 items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold whitespace-nowrap"
                  >
                    <Phone className="h-3.5 w-3.5" />
                    <span>חיוג מהיר</span>
                  </a>

                  {contact.whatsapp && (
                    <a
                      href={`https://wa.me/${contact.whatsapp}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-surface flex flex-1 items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold whitespace-nowrap text-emerald-600 dark:text-emerald-400"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>וואטסאפ</span>
                    </a>
                  )}

                  <Button
                    variant="surface"
                    onClick={() => handleCopy(contact)}
                    aria-label={`העתק מספר של ${contact.name}`}
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>הועתק</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>העתק</span>
                      </>
                    )}
                  </Button>
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
