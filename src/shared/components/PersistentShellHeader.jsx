import { useEffect, useMemo, useRef, useState } from 'react';
import { ElectroHubLogo } from './HudVisuals.jsx';
import { SEARCH_CATEGORIES, querySearchIndex } from '../../features/search/smartSearch.js';
import '../../features/home/HomeScreen.css';

function openSearch(value = '') {
  if (typeof window !== 'undefined' && typeof window.openSmartSearch === 'function') {
    window.openSmartSearch(value);
  }
}

function getCurrentRoutePath() {
  if (typeof window === 'undefined') return 'home';
  const raw = String(window.location.hash || '').replace(/^#/, '').trim();
  return raw || 'home';
}

const MOBILE_MORE_ITEMS = [
  { id: 'equipment', label: 'ציוד ומכונות', icon: 'precision_manufacturing' },
  { id: 'faults', label: 'תקלות ופתרונות', icon: 'bolt' },
  { id: 'contacts', label: 'אנשי קשר', icon: 'contacts' },
  { id: 'documents', label: 'מסמכים', icon: 'description' },
  { id: 'settings', label: 'הגדרות', icon: 'settings' },
];

export default function PersistentShellHeader() {
  const [query, setQuery] = useState('');
  const [activeCat, setActiveCat] = useState('all');
  const [currentRoute, setCurrentRoute] = useState(getCurrentRoutePath);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  );
  const [isTabHidden, setIsTabHidden] = useState(false);
  const searchInputRef = useRef(null);
  const searchWrapRef = useRef(null);
  const moreWrapRef = useRef(null);
  const moreBtnRef = useRef(null);

  useEffect(() => {
    const onVisibility = () => {
      setIsTabHidden(document.visibilityState === 'hidden');
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => {
      setIsMobile(mq.matches);
      if (!mq.matches) setIsPopoverOpen(false);
    };
    sync();
    mq.addEventListener('change', sync);
    window.addEventListener('resize', sync, { passive: true });
    return () => {
      mq.removeEventListener('change', sync);
      window.removeEventListener('resize', sync);
    };
  }, []);

  // Reset mobile search popover, More sheet, and sync active route on route change
  useEffect(() => {
    const syncRoute = (e) => {
      const nextPath = String(e?.detail?.path || getCurrentRoutePath()).replace(/^#/, '').trim() || 'home';
      setCurrentRoute(nextPath);
      setIsPopoverOpen(false);
      setIsMoreOpen(false);
      setQuery('');
      setActiveCat('all');
    };
    window.addEventListener('eh-route-change', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('eh-route-change', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  // Hide bottom nav while mobile virtual keyboard is open on focused inputs
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const isInputEl = (el) =>
      el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT');
    const onFocusIn = (e) => {
      if (window.matchMedia('(max-width: 767px)').matches && isInputEl(e.target)) {
        setIsKeyboardOpen(true);
      }
    };
    const onFocusOut = () => {
      window.setTimeout(() => {
        if (!isInputEl(document.activeElement)) {
          setIsKeyboardOpen(false);
        }
      }, 60);
    };
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  // Close mobile anchored popover on outside click/tap
  useEffect(() => {
    if (!isPopoverOpen) return undefined;
    const onOutside = (e) => {
      if (searchWrapRef.current && !searchWrapRef.current.contains(e.target)) {
        setIsPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('touchstart', onOutside, { passive: true });
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('touchstart', onOutside);
    };
  }, [isPopoverOpen]);

  // Close mobile "עוד" popover on outside click/tap or Escape
  useEffect(() => {
    if (!isMoreOpen) return undefined;
    const onOutside = (e) => {
      const inPopover = moreWrapRef.current && moreWrapRef.current.contains(e.target);
      const inBtn = moreBtnRef.current && moreBtnRef.current.contains(e.target);
      if (!inPopover && !inBtn) {
        setIsMoreOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setIsMoreOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('touchstart', onOutside, { passive: true });
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('touchstart', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [isMoreOpen]);

  const searchResult = useMemo(() => {
    if (!isMobile || !isPopoverOpen || !query.trim()) {
      return { matches: [], counts: { all: 0 } };
    }
    return querySearchIndex(query, activeCat);
  }, [isMobile, isPopoverOpen, query, activeCat]);

  const handleSelectMobileResult = (item) => {
    if (!item) return;
    setIsPopoverOpen(false);
    setQuery('');
    setActiveCat('all');
    if (searchInputRef.current) searchInputRef.current.blur();
    if (typeof window !== 'undefined' && typeof window.navigateTo === 'function') {
      window.navigateTo(item.path, false);
    }
  };

  const topSection = currentRoute.split('/')[0] || 'home';

  const navigateFromMobileNav = (target) => {
    setIsMoreOpen(false);
    if (typeof window !== 'undefined' && typeof window.navigateTo === 'function') {
      window.navigateTo(target);
    }
  };

  return (
    <div className={`rx-root rx-shell-header-root${isTabHidden ? ' rx-anims-paused' : ''}`}>
      <header className="rx-header">
        {/* Compact single-row 56px Mobile Header (<768px only): Profile + Bell on right (RTL start), ElectroHub on left (RTL end) */}
        <div className="rx-mobile-topbar">
          <div className="rx-mobile-topbar-actions">
            <button
              type="button"
              className="rx-mobile-icon-btn"
              data-future-feature="user-profile"
              aria-label="פרופיל משתמש"
              title="פרופיל משתמש"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="8.5" r="3.5" />
                <path d="M5.5 19.5c1.3-3.2 3.7-4.7 6.5-4.7s5.2 1.5 6.5 4.7" />
              </svg>
            </button>

            <button
              type="button"
              className="rx-mobile-icon-btn"
              data-future-feature="notifications"
              aria-label="התראות"
              title="התראות"
              onClick={(e) => {
                e.stopPropagation();
                if (typeof document !== 'undefined') {
                  document.getElementById('bell-btn')?.click();
                }
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
            </button>
          </div>

          <button
            type="button"
            className="rx-mobile-brand-btn"
            aria-label="ElectroHub — חזרה לדף הבית"
            onClick={() => {
              if (typeof window !== 'undefined' && typeof window.navigateTo === 'function') {
                window.navigateTo('home');
              }
            }}
          >
            <span className="rx-brand-wordmark" dir="ltr">
              <span className="rx-brand-metal">Electro</span>
              <span className="rx-brand-accent">Hub</span>
            </span>
          </button>
        </div>

        <div className="rx-heading">
          <div className="rx-hero-logo-slot">
            <button
              type="button"
              className="rx-logo-home-btn"
              aria-label="ElectroHub 3.0 — חזרה לדף הבית"
              onClick={() => {
                if (typeof window !== 'undefined' && typeof window.navigateTo === 'function') {
                  window.navigateTo('home');
                }
              }}
            >
              <ElectroHubLogo />
            </button>
          </div>

          <h1 className="rx-title">פורטל ניהול ציוד ומערכות אלקטרו־מכניות</h1>
          <p className="rx-subtitle">המחלקה לשירותים טכניים | המרכז הרפואי האוניברסיטאי ברזילי</p>
        </div>

        <div ref={searchWrapRef} className="rx-search-wrap">
          <div
            className={`rx-search${isSearchFocused ? ' is-focused' : ''}${isMobile && isPopoverOpen ? ' is-popover-open' : ''}`}
            onClick={(e) => {
              if (e.target !== searchInputRef.current && searchInputRef.current) {
                searchInputRef.current.focus();
              }
            }}
          >
            <svg
              className="rx-search-icon"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.85"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <line x1="20" y1="20" x2="16.2" y2="16.2" />
            </svg>
            <input
              ref={searchInputRef}
              id="rx-search"
              className="rx-search-input"
              type="search"
              autoComplete="off"
              value={query}
              placeholder="חיפוש ציוד, תקלות, אנשי קשר ומסמכים..."
              aria-label="חיפוש מהיר"
              aria-expanded={isMobile ? isPopoverOpen : undefined}
              onFocus={() => {
                setIsSearchFocused(true);
                const mobileNow = typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;
                if (mobileNow !== isMobile) setIsMobile(mobileNow);
                if (mobileNow && query.trim()) setIsPopoverOpen(true);
              }}
              onBlur={() => setIsSearchFocused(false)}
              onChange={(e) => {
                const value = e.target.value;
                const mobileNow = typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;
                if (mobileNow !== isMobile) setIsMobile(mobileNow);
                if (mobileNow) {
                  setQuery(value);
                  if (value.trim()) {
                    setIsPopoverOpen(true);
                  } else {
                    setIsPopoverOpen(false);
                    setActiveCat('all');
                  }
                  return;
                }
                if (value.trim()) {
                  setQuery('');
                  openSearch(value);
                } else {
                  setQuery(value);
                }
              }}
              onKeyDown={(e) => {
                const mobileNow = typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;
                if (e.key === 'Escape' && mobileNow && isPopoverOpen) {
                  e.preventDefault();
                  setIsPopoverOpen(false);
                  return;
                }
                if (e.key === 'Enter') {
                  if (mobileNow) {
                    if (searchResult.matches[0]) {
                      e.preventDefault();
                      handleSelectMobileResult(searchResult.matches[0]);
                    }
                  } else {
                    openSearch(query);
                  }
                }
              }}
            />
            <kbd className="rx-kbd" dir="ltr">
              CTRL+K
            </kbd>
            <span className="rx-search-focus-line" aria-hidden="true" />
          </div>

          {/* Mobile Anchored Search Popover (<768px only) */}
          {isMobile && isPopoverOpen && query.trim() && (
            <div
              id="eh-anchored-search-popover"
              className="rx-anchored-search"
              role="region"
              aria-label="תוצאות חיפוש"
            >
              <div className="rx-anchored-cats" role="tablist" aria-label="סינון תוצאות חיפוש">
                {SEARCH_CATEGORIES.map((cat) => {
                  const count = searchResult.counts[cat.id] ?? 0;
                  const active = activeCat === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      className={`rx-anchored-cat-chip${active ? ' is-active' : ''}`}
                      onClick={() => setActiveCat(cat.id)}
                    >
                      <span>{cat.label}</span>
                      <span dir="ltr" className="rx-anchored-cat-count">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="rx-anchored-results" role="listbox" aria-label="רשימת תוצאות">
                {searchResult.matches.length === 0 ? (
                  <div className="rx-anchored-empty">
                    לא נמצאו תוצאות עבור &quot;{query.trim()}&quot;
                  </div>
                ) : (
                  searchResult.matches.map((item) => {
                    const firstPhone = item.phone
                      ? item.phone.split(/[\/,]/)[0].trim().replace(/[^0-9+*#]/g, '')
                      : '';
                    return (
                      <div
                        key={item.id}
                        role="option"
                        aria-selected="false"
                        className="rx-anchored-row"
                        onClick={(e) => {
                          if (e.target.closest('[data-anchored-phone]')) return;
                          handleSelectMobileResult(item);
                        }}
                      >
                        <span className="rx-anchored-badge">{item.catLabel}</span>
                        <span className="rx-anchored-row-main">
                          <span className="rx-anchored-row-title">{item.title}</span>
                          {item.subtitle && (
                            <span className="rx-anchored-row-sub">{item.subtitle}</span>
                          )}
                        </span>
                        {firstPhone && (
                          <a
                            href={`tel:${firstPhone}`}
                            data-anchored-phone="true"
                            aria-label={`חיוג אל ${item.title}`}
                            className="rx-anchored-phone"
                          >
                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                              call
                            </span>
                          </a>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Compact "עוד" Popover anchored above the More button (<768px only, no screen dimming) */}
      {!isKeyboardOpen && isMoreOpen && (
        <div
          ref={moreWrapRef}
          id="eh-mobile-more-sheet"
          className="eh-mobile-more-popover no-print"
          role="menu"
          aria-label="אפשרויות נוספות"
        >
          {MOBILE_MORE_ITEMS.map((item) => {
            const active = topSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                className={`eh-mobile-more-item${active ? ' is-active' : ''}`}
                onClick={() => navigateFromMobileNav(item.id)}
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Fixed Native-Style Mobile Bottom Navigation (<768px only, RTL: בית | משימות | ביקורות | עוד) */}
      {!isKeyboardOpen && (
        <nav id="eh-mobile-bottom-nav" className="eh-mobile-bottom-nav no-print" aria-label="ניווט תחתון">
          <button
            type="button"
            className={`eh-mobile-nav-item${topSection === 'home' && !isMoreOpen ? ' is-active' : ''}`}
            aria-current={topSection === 'home' ? 'page' : undefined}
            onClick={() => navigateFromMobileNav('home')}
          >
            <svg className="eh-mobile-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-8.5Z" />
              <path d="M9.5 20.5v-6h5v6" />
            </svg>
            <span className="eh-mobile-nav-label">בית</span>
          </button>

          <button
            type="button"
            className={`eh-mobile-nav-item${topSection === 'schedule' && !isMoreOpen ? ' is-active' : ''}`}
            aria-current={topSection === 'schedule' ? 'page' : undefined}
            onClick={() => navigateFromMobileNav('schedule')}
          >
            <svg className="eh-mobile-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
              <path d="M8 3v3.5M16 3v3.5M3.5 10h17" />
              <path d="M8.5 14.5h2M13.5 14.5h2M8.5 17.5h2" />
            </svg>
            <span className="eh-mobile-nav-label">משימות</span>
          </button>

          <button
            type="button"
            className={`eh-mobile-nav-item${topSection === 'inspections' && !isMoreOpen ? ' is-active' : ''}`}
            aria-current={topSection === 'inspections' ? 'page' : undefined}
            onClick={() => navigateFromMobileNav('inspections')}
          >
            <svg className="eh-mobile-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="5" y="4" width="14" height="17" rx="2.5" />
              <path d="M9.5 4V3h5v1" />
              <path d="m8.5 12 2.2 2.2 4.8-4.8" />
            </svg>
            <span className="eh-mobile-nav-label">ביקורות</span>
          </button>

          <button
            ref={moreBtnRef}
            type="button"
            className={`eh-mobile-nav-item${isMoreOpen || MOBILE_MORE_ITEMS.some((m) => m.id === topSection) ? ' is-active' : ''}`}
            aria-expanded={isMoreOpen}
            aria-haspopup="menu"
            aria-controls="eh-mobile-more-sheet"
            onClick={() => setIsMoreOpen((prev) => !prev)}
          >
            <svg className="eh-mobile-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="6" cy="12" r="1.4" fill="currentColor" stroke="none" />
              <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
              <circle cx="18" cy="12" r="1.4" fill="currentColor" stroke="none" />
            </svg>
            <span className="eh-mobile-nav-label">עוד</span>
          </button>
        </nav>
      )}
    </div>
  );
}
