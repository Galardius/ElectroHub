import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as Accordion from '@radix-ui/react-accordion';
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  Copy,
  Flame,
  Mail,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  Utensils,
  Wind,
  Wrench,
  X,
} from 'lucide-react';
import AnimatedList from '../../components/AnimatedList.jsx';
import { getContent } from '../../core/contentStore.js';
import { highlightAndScrollTarget, normalizeText } from '../../shared/utils/formatters.js';
import './ContactsView.css';

function getDomainIcon(contact) {
  const cat = contact.category || '';
  const dom = contact.domain || '';
  if (cat === 'elevators') return ArrowUpDown;
  if (cat === 'sterile') return ShieldCheck;
  if (cat === 'kitchen') {
    if (dom.includes('חלוקת')) return Flame;
    return Utensils;
  }
  if (dom.includes('אוויר')) return Wind;
  return Wrench;
}

function parsePhones(rawPhone) {
  return String(rawPhone || '')
    .split(/[\/,]/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function toTelHref(phoneStr) {
  return String(phoneStr || '').replace(/[^0-9+*#]/g, '');
}

function toWhatsAppHref(rawPhone) {
  const parts = parsePhones(rawPhone);
  for (const part of parts) {
    const digits = part.replace(/\D/g, '');
    if (/^05\d{8}$/.test(digits)) {
      return `https://wa.me/972${digits.slice(1)}`;
    }
  }
  return null;
}

export default function ContactsView() {
  const content = getContent();
  const cv = content.contactsView || {};
  const list = useMemo(
    () => (content.itemsByPath && content.itemsByPath.contacts) || [],
    [content]
  );
  const categories = useMemo(() => cv.categories || [{ id: 'all', label: 'הכל' }], [cv]);

  const [activeCat, setActiveCat] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [openValue, setOpenValue] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const copyTimerRef = useRef(null);
  const containerRef = useRef(null);

  const categoryCounts = useMemo(() => {
    const counts = { all: list.length };
    categories.forEach((c) => {
      if (c.id !== 'all') {
        counts[c.id] = list.filter((item) => item.category === c.id).length;
      }
    });
    return counts;
  }, [list, categories]);

  const filtered = useMemo(() => {
    const normQ = normalizeText(searchQuery);
    const terms = normQ ? normQ.split(' ').filter(Boolean) : [];
    return list.filter((c) => {
      if (activeCat !== 'all' && c.category !== activeCat) return false;
      if (!terms.length) return true;
      const hay = normalizeText(
        `${c.title || ''} ${c.domain || ''} ${c.meta || ''} ${c.notes || ''} ${c.phone || ''} ${c.email || ''}`
      );
      return terms.every((t) => hay.includes(t));
    });
  }, [list, activeCat, searchQuery]);

  const handleCopyPhone = useCallback(async (id, phone) => {
    if (!phone) return;
    try {
      await navigator.clipboard.writeText(phone);
    } catch {
      const el = document.createElement('textarea');
      el.value = phone;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedId(id);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedId(null);
    }, 1300);
  }, []);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Listen for Global Search target focus or normal-navigation reset
  useEffect(() => {
    const onFocusTarget = (e) => {
      const target = e?.detail;
      if (!target) return;
      setActiveCat('all');
      setSearchQuery('');
      const targetId =
        target.contactId !== null && target.contactId !== undefined
          ? String(target.contactId)
          : '';
      if (targetId) {
        setOpenValue(targetId);
        window.requestAnimationFrame(() => {
          const el = containerRef.current?.querySelector(
            `[data-contact-id="${CSS.escape(targetId)}"]`
          );
          if (el) highlightAndScrollTarget(el);
        });
      }
    };
    const onReset = () => {
      setActiveCat('all');
      setSearchQuery('');
      setOpenValue('');
    };
    const onRouteChange = () => {
      setOpenValue('');
    };
    window.addEventListener('eh-contacts-focus', onFocusTarget);
    window.addEventListener('eh-contacts-reset', onReset);
    window.addEventListener('eh-route-change', onRouteChange);
    return () => {
      window.removeEventListener('eh-contacts-focus', onFocusTarget);
      window.removeEventListener('eh-contacts-reset', onReset);
      window.removeEventListener('eh-route-change', onRouteChange);
    };
  }, []);

  // Reset expanded row whenever category filter or search query changes
  useEffect(() => {
    setOpenValue('');
  }, [activeCat, searchQuery]);

  const handleAnimatedSelect = useCallback((contact, _idx, event) => {
    if (!contact) return;
    // Radix Accordion.Trigger already toggles on pointer/click; only toggle here for keyboard Enter
    if (event?.target?.closest?.('.eh-contact-trigger')) return;
    const val = String(contact.id ?? '');
    setOpenValue((prev) => (prev === val ? '' : val));
  }, []);

  return (
    <div ref={containerRef} className="eh-contacts-hud" dir="rtl">
      {/* Sticky Category Filter Bar + Compact Search */}
      <div className="eh-contacts-sticky-bar">
        <div
          className="eh-contacts-cat-list"
          role="tablist"
          aria-label="סינון לפי תחום ספק"
        >
          {categories.map((cat) => {
            const active = activeCat === cat.id;
            const count = categoryCounts[cat.id] ?? 0;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                data-ccat={cat.id}
                aria-selected={active}
                onClick={() => setActiveCat(cat.id)}
                className={`eh-contacts-cat-pill${active ? ' is-active' : ''}`}
              >
                <span>{cat.label}</span>
                <bdi dir="ltr" className="eh-contacts-cat-count">
                  ({count})
                </bdi>
              </button>
            );
          })}
        </div>

        <div className="eh-contacts-search-box">
          <Search className="eh-contacts-search-icon" size={15} aria-hidden="true" />
          <input
            id="contacts-local-search"
            type="search"
            autoComplete="off"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="חיפוש..."
            aria-label="סינון ספקים ואנשי קשר"
            className="eh-contacts-search-input"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="נקה חיפוש"
              className="eh-contacts-search-clear"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable AnimatedList + Single-Expand Radix Accordion */}
      {filtered.length === 0 ? (
        <div className="eh-empty-state text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {content.search?.noResults || 'לא נמצאו תוצאות'}
        </div>
      ) : (
        <Accordion.Root
          type="single"
          collapsible
          dir="rtl"
          value={openValue}
          onValueChange={setOpenValue}
          className="eh-contacts-accordion-root"
        >
          <AnimatedList
            items={filtered}
            getItemKey={(c, idx) => c.id ?? idx}
            onItemSelect={handleAnimatedSelect}
            showGradients={false}
            enableArrowNavigation={true}
            displayScrollbar={false}
            scrollContainerClassName="eh-contacts-list-flow"
            initialSelectedIndex={-1}
            renderItem={(c, idx, isSelected) => {
              const itemId = String(c.id ?? idx);
              const isOpen = openValue === itemId;
              const DomainIcon = getDomainIcon(c);
              const phoneParts = parsePhones(c.phone);
              const primaryPhone = phoneParts[0] || '';
              const primaryTel = toTelHref(primaryPhone);
              const hasPhone = Boolean(primaryTel);
              const waHref = toWhatsAppHref(c.phone);
              const hasEmail = Boolean((c.email || '').trim());
              const isCopied = copiedId === itemId;

              return (
                <Accordion.Item
                  value={itemId}
                  data-contact-id={itemId}
                  className={`eh-contact-row eh-search-target${isOpen ? ' is-open' : ''}${isSelected && !isOpen ? ' is-hovered' : ''}`}
                >
                  <Accordion.Header asChild>
                    <div className="eh-contact-header">
                      <Accordion.Trigger className="eh-contact-trigger">
                        <div className="eh-contact-col-vendor">
                          <span className="eh-contact-domain-icon" aria-hidden="true">
                            <DomainIcon size={16} strokeWidth={1.75} />
                          </span>
                          <span className="eh-contact-title">{c.title}</span>
                        </div>

                        <div className="eh-contact-col-scope">
                          <span className="eh-contact-scope">
                            {c.domain}
                            {c.meta ? ` · ${c.meta}` : ''}
                          </span>
                        </div>

                        <div className="eh-contact-col-actions">
                          {hasPhone ? (
                            <bdi dir="ltr" className="eh-contact-phone-preview">
                              {primaryPhone}
                            </bdi>
                          ) : (
                            <span className="eh-contact-no-phone">
                              {cv.noPhoneLabel || 'ממתין לאימות'}
                            </span>
                          )}

                          {hasPhone && (
                            <a
                              href={`tel:${primaryTel}`}
                              onClick={(e) => e.stopPropagation()}
                              onKeyDown={(e) => e.stopPropagation()}
                              title={`חיוג אל ${c.title}`}
                              aria-label={`חיוג אל ${c.title}`}
                              className="eh-contact-quick-call"
                            >
                              <Phone size={15} strokeWidth={1.9} aria-hidden="true" />
                            </a>
                          )}

                          <span className="eh-contact-chevron" aria-hidden="true">
                            <ChevronDown size={16} strokeWidth={1.9} />
                          </span>
                        </div>
                      </Accordion.Trigger>
                    </div>
                  </Accordion.Header>

                  <Accordion.Content className="eh-contact-content">
                    <div className="eh-contact-panel">
                      <div className="eh-contact-details">
                        <div className="eh-contact-detail-row">
                          <span className="eh-contact-detail-label">ספק / תחום:</span>
                          <span className="eh-contact-detail-value">
                            {c.title} — {c.domain}
                          </span>
                        </div>

                        {c.meta && (
                          <div className="eh-contact-detail-row">
                            <span className="eh-contact-detail-label">ציוד ואחריות:</span>
                            <span className="eh-contact-detail-value">{c.meta}</span>
                          </div>
                        )}

                        {c.notes && (
                          <div className="eh-contact-detail-row">
                            <span className="eh-contact-detail-label">הערות ומוקדים:</span>
                            <span className="eh-contact-detail-value">{c.notes}</span>
                          </div>
                        )}

                        {phoneParts.length > 0 && (
                          <div className="eh-contact-detail-row">
                            <span className="eh-contact-detail-label">טלפונים:</span>
                            <span className="eh-contact-phones-list">
                              {phoneParts.map((part, pIdx) => {
                                const tel = toTelHref(part);
                                return (
                                  <span key={part} className="eh-contact-phone-entry">
                                    {pIdx > 0 && (
                                      <span className="eh-contact-phone-sep" aria-hidden="true">
                                        /
                                      </span>
                                    )}
                                    {tel ? (
                                      <a href={`tel:${tel}`} className="eh-contact-phone-link">
                                        <bdi dir="ltr">{part}</bdi>
                                      </a>
                                    ) : (
                                      <bdi dir="ltr">{part}</bdi>
                                    )}
                                  </span>
                                );
                              })}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="eh-contact-actions" dir="rtl">
                        {hasPhone && (
                          <a
                            href={`tel:${primaryTel}`}
                            className="eh-contact-action-btn is-primary"
                            aria-label={`חיוג אל ${c.title}`}
                          >
                            <Phone size={15} aria-hidden="true" />
                            <span>חיוג</span>
                          </a>
                        )}

                        {waHref && (
                          <a
                            href={waHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="eh-contact-action-btn"
                            aria-label={`פתיחת WhatsApp אל ${c.title}`}
                          >
                            <MessageCircle size={15} aria-hidden="true" />
                            <span>WhatsApp</span>
                          </a>
                        )}

                        {hasPhone && (
                          <button
                            type="button"
                            onClick={() => handleCopyPhone(itemId, primaryPhone)}
                            className="eh-contact-action-btn"
                            aria-label={`העתק מספר טלפון של ${c.title}`}
                          >
                            {isCopied ? (
                              <Check size={15} className="eh-contact-copied-icon" aria-hidden="true" />
                            ) : (
                              <Copy size={15} aria-hidden="true" />
                            )}
                            <span>{isCopied ? 'הועתק' : 'העתק'}</span>
                          </button>
                        )}

                        {hasEmail && (
                          <a
                            href={`mailto:${c.email}`}
                            className="eh-contact-action-btn"
                            aria-label={`שלח אימייל אל ${c.title}`}
                          >
                            <Mail size={15} aria-hidden="true" />
                            <bdi dir="ltr">{c.email}</bdi>
                          </a>
                        )}
                      </div>
                    </div>
                  </Accordion.Content>
                </Accordion.Item>
              );
            }}
          />
        </Accordion.Root>
      )}
    </div>
  );
}
