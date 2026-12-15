import { useEffect, useMemo, useRef, useState } from 'react';
import { ElectroHubLogo } from './HudVisuals.jsx';
import {
  DEFAULT_SEARCH_LIMIT,
  SEARCH_CATEGORIES,
  formatSearchCount,
  querySearchIndex,
} from '../../features/search/smartSearch.js';
import '../../features/home/HomeScreen.css';

function getCurrentRoutePath() {
  if (typeof window === 'undefined') return 'home';
  const raw = String(window.location.hash || '').replace(/^#/, '').trim();
  return raw || 'home';
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderHighlightedText(text, rawQuery) {
  const str = String(text || '');
  const terms = String(rawQuery || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!str || !terms.length) return str;

  const uniqueTerms = Array.from(new Set(terms)).sort((a, b) => b.length - a.length);
  const pattern = new RegExp(`(${uniqueTerms.map(escapeRegExp).join('|')})`, 'gi');
  const parts = str.split(pattern);
  if (parts.length <= 1) return str;

  return parts.map((part, idx) =>
    idx % 2 === 1 ? (
      <mark key={idx} className="rx-search-mark">
        {part}
      </mark>
    ) : (
      part
    )
  );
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
  const [resultLimit, setResultLimit] = useState(DEFAULT_SEARCH_LIMIT);
  const [activeIdx, setActiveIdx] = useState(0);
  const [currentRoute, setCurrentRoute] = useState(getCurrentRoutePath);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : true
  );
  const searchInputRef = useRef(null);
  const searchWrapRef = useRef(null);
  const listboxRef = useRef(null);
  const moreWrapRef = useRef(null);
  const moreBtnRef = useRef(null);

  useEffect(() => {
    const onThemeChange = (e) => {
      if (e?.detail?.mode) {
        setIsDarkMode(e.detail.mode === 'dark');
      } else {
        setIsDarkMode(document.documentElement.classList.contains('dark'));
      }
    };
    window.addEventListener('eh-theme-mode-change', onThemeChange);
    return () => window.removeEventListener('eh-theme-mode-change', onThemeChange);
  }, []);

  const toggleThemeMode = () => {
    const nextMode = isDarkMode ? 'light' : 'dark';
    if (typeof window !== 'undefined' && typeof window.setThemeMode === 'function') {
      window.setThemeMode(nextMode);
    } else if (typeof document !== 'undefined') {
      document.getElementById('header-theme-toggle')?.click();
    }
  };

  const openMobileSearch = (initialQuery = '') => {
    setIsMoreOpen(false);
    setIsMobileSearchOpen(true);
    if (typeof initialQuery === 'string' && initialQuery.trim()) {
      setQuery(initialQuery);
      setActiveIdx(0);
      setResultLimit(DEFAULT_SEARCH_LIMIT);
      setIsPopoverOpen(true);
    }
    window.requestAnimationFrame(() => {
      const input = searchInputRef.current;
      if (input) {
        input.focus();
        if (input.value) {
          input.select();
        }
      }
    });
  };

  const closeMobileSearch = () => {
    setIsMobileSearchOpen(false);
    setIsPopoverOpen(false);
    if (searchInputRef.current) {
      searchInputRef.current.blur();
    }
  };

  useEffect(() => {
    const onOpenMobileSearch = (e) => {
      openMobileSearch(e?.detail?.initialQuery || '');
    };
    const onCloseMobileSearch = () => {
      closeMobileSearch();
    };
    window.addEventListener('eh-open-mobile-search', onOpenMobileSearch);
    window.addEventListener('eh-close-mobile-search', onCloseMobileSearch);
    return () => {
      window.removeEventListener('eh-open-mobile-search', onOpenMobileSearch);
      window.removeEventListener('eh-close-mobile-search', onCloseMobileSearch);
    };
  }, []);

  useEffect(() => {
    const onVisibility = () => {
      setIsTabHidden(document.visibilityState === 'hidden');
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Global CTRL+K / Cmd+K focuses the inline search input (or opens mobile overlay on <768px)
  useEffect(() => {
    const onGlobalKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (window.matchMedia('(max-width: 767px)').matches) {
          openMobileSearch();
          return;
        }
        const input = searchInputRef.current;
        if (!input) return;
        input.focus();
        if (input.value) {
          input.select();
          if (input.value.trim()) {
            setIsPopoverOpen(true);
          }
        }
      }
    };
    document.addEventListener('keydown', onGlobalKeyDown);
    return () => document.removeEventListener('keydown', onGlobalKeyDown);
  }, []);

  // Reset search dropdown, More sheet, and sync active route on route change / back-forward
  useEffect(() => {
    const syncRoute = (e) => {
      const nextPath =
        String(e?.detail?.path || getCurrentRoutePath())
          .replace(/^#/, '')
          .trim() || 'home';
      setCurrentRoute(nextPath);
      setIsPopoverOpen(false);
      setIsMobileSearchOpen(false);
      setIsMoreOpen(false);
      setQuery('');
      setActiveCat('all');
      setActiveIdx(0);
      setResultLimit(DEFAULT_SEARCH_LIMIT);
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

  // Close anchored search dropdown on outside click/tap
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

  const trimmedQuery = query.trim();
  const isDropdownVisible = Boolean(isPopoverOpen && trimmedQuery);

  const searchResult = useMemo(() => {
    if (!isDropdownVisible) {
      return { matches: [], counts: { all: 0 }, totalCount: 0, hasMore: false };
    }
    return querySearchIndex(trimmedQuery, activeCat, resultLimit);
  }, [isDropdownVisible, trimmedQuery, activeCat, resultLimit]);

  const clampedActiveIdx =
    searchResult.matches.length > 0
      ? Math.min(activeIdx, searchResult.matches.length - 1)
      : -1;

  const activeOptionId =
    isDropdownVisible && clampedActiveIdx >= 0
      ? `eh-search-opt-${clampedActiveIdx}`
      : undefined;

  // Keep keyboard-selected option visible inside scrollable dropdown
  useEffect(() => {
    if (!isDropdownVisible || clampedActiveIdx < 0 || !listboxRef.current) return;
    const activeEl = listboxRef.current.querySelector(
      `#eh-search-opt-${clampedActiveIdx}`
    );
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [isDropdownVisible, clampedActiveIdx]);

  const clearSearch = (keepFocus = true) => {
    setQuery('');
    setActiveCat('all');
    setActiveIdx(0);
    setResultLimit(DEFAULT_SEARCH_LIMIT);
    setIsPopoverOpen(false);
    if (keepFocus && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  };

  const handleSelectResult = (item) => {
    if (!item) return;
    setIsPopoverOpen(false);
    setIsMobileSearchOpen(false);
    setQuery('');
    setActiveCat('all');
    setActiveIdx(0);
    setResultLimit(DEFAULT_SEARCH_LIMIT);
    if (searchInputRef.current) searchInputRef.current.blur();
    if (typeof window !== 'undefined' && typeof window.navigateTo === 'function') {
      window.navigateTo(item.path, false, false, item.navTarget || null);
    }
  };

  const topSection = currentRoute.split('/')[0] || 'home';
  const isHomeRoute = topSection === 'home';

  const navigateFromMobileNav = (target) => {
    setIsMoreOpen(false);
    if (typeof window !== 'undefined' && typeof window.navigateTo === 'function') {
      window.navigateTo(target);
    }
  };

  return (
    <div className={`rx-root rx-shell-header-root${isTabHidden ? ' rx-anims-paused' : ''}`}>
      <header className={`rx-header${!isHomeRoute ? ' is-subpage' : ''}`}>
        {/* Compact single-row Mobile Header (<768px only): Theme + Bell + Profile on right (RTL start), ElectroHub on left (RTL end) */}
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

            <button
              type="button"
              id="mobile-header-theme-toggle"
              className="rx-mobile-icon-btn"
              aria-label={isDarkMode ? 'החלף למצב בהיר' : 'החלף למצב כהה'}
              title={isDarkMode ? 'החלף למצב בהיר' : 'החלף למצב כהה'}
              onClick={toggleThemeMode}
            >
              {isDarkMode ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                </svg>
              )}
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

        {isHomeRoute && (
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
        )}

        {isMobileSearchOpen && (
          <div
            className="rx-mobile-search-backdrop"
            aria-hidden="true"
            onClick={closeMobileSearch}
          />
        )}

        <div
          ref={searchWrapRef}
          className={`rx-search-wrap${isMobileSearchOpen ? ' is-mobile-overlay-open' : ''}`}
          role={isMobileSearchOpen ? 'dialog' : undefined}
          aria-modal={isMobileSearchOpen ? 'true' : undefined}
          aria-label={isMobileSearchOpen ? 'חיפוש מהיר במערכת' : undefined}
        >
          <div
            className={`rx-search${isSearchFocused ? ' is-focused' : ''}${isDropdownVisible ? ' is-popover-open' : ''}`}
            onClick={(e) => {
              if (e.target.closest('.rx-search-clear') || e.target.closest('.rx-mobile-search-close')) return;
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
              placeholder={isMobileSearchOpen ? 'חיפוש...' : 'חיפוש ציוד, תקלות, אנשי קשר ומסמכים...'}
              aria-label="חיפוש מהיר במערכת"
              role="combobox"
              aria-autocomplete="list"
              aria-haspopup="listbox"
              aria-expanded={isDropdownVisible}
              aria-controls="eh-anchored-search-listbox"
              aria-activedescendant={activeOptionId}
              onFocus={() => {
                setIsSearchFocused(true);
                if (query.trim()) {
                  setIsPopoverOpen(true);
                }
              }}
              onBlur={() => setIsSearchFocused(false)}
              onChange={(e) => {
                const value = e.target.value;
                setQuery(value);
                setActiveIdx(0);
                setResultLimit(DEFAULT_SEARCH_LIMIT);
                if (value.trim()) {
                  setIsPopoverOpen(true);
                } else {
                  setIsPopoverOpen(false);
                  setActiveCat('all');
                }
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  if (isDropdownVisible) {
                    e.preventDefault();
                    setIsPopoverOpen(false);
                  } else if (isMobileSearchOpen) {
                    e.preventDefault();
                    closeMobileSearch();
                  }
                  return;
                }
                if (e.key === 'ArrowDown') {
                  if (isDropdownVisible && searchResult.matches.length > 0) {
                    e.preventDefault();
                    setActiveIdx((prev) => (prev + 1) % searchResult.matches.length);
                  }
                  return;
                }
                if (e.key === 'ArrowUp') {
                  if (isDropdownVisible && searchResult.matches.length > 0) {
                    e.preventDefault();
                    setActiveIdx(
                      (prev) =>
                        (prev - 1 + searchResult.matches.length) %
                        searchResult.matches.length
                    );
                  }
                  return;
                }
                if (e.key === 'Enter') {
                  if (isDropdownVisible && clampedActiveIdx >= 0 && searchResult.matches[clampedActiveIdx]) {
                    e.preventDefault();
                    handleSelectResult(searchResult.matches[clampedActiveIdx]);
                  }
                }
              }}
            />
            {query.length > 0 && (
              <button
                type="button"
                className="rx-search-clear"
                aria-label="נקה חיפוש"
                title="נקה חיפוש"
                onClick={(e) => {
                  e.stopPropagation();
                  clearSearch(true);
                }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            )}
            {isMobileSearchOpen && (
              <button
                type="button"
                className="rx-mobile-search-close"
                aria-label="סגור חיפוש"
                onClick={(e) => {
                  e.stopPropagation();
                  closeMobileSearch();
                }}
              >
                סגור
              </button>
            )}
            <kbd className="rx-kbd" dir="ltr">
              CTRL+K
            </kbd>
            <span className="rx-search-focus-line" aria-hidden="true" />
          </div>

          <div className="sr-only" aria-live="polite" aria-atomic="true">
            {isDropdownVisible ? formatSearchCount(searchResult.totalCount) : ''}
          </div>

          {/* Unified Responsive Inline Autocomplete Dropdown (Desktop & Mobile) */}
          {isDropdownVisible && (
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
                      onClick={() => {
                        setActiveCat(cat.id);
                        setActiveIdx(0);
                        setResultLimit(DEFAULT_SEARCH_LIMIT);
                      }}
                    >
                      <span>{cat.label}</span>
                      <span dir="ltr" className="rx-anchored-cat-count">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div
                ref={listboxRef}
                id="eh-anchored-search-listbox"
                className="rx-anchored-results"
                role="listbox"
                aria-label="רשימת תוצאות"
              >
                {searchResult.matches.length === 0 ? (
                  <div className="rx-anchored-empty">
                    לא נמצאו תוצאות עבור &quot;{trimmedQuery}&quot;
                  </div>
                ) : (
                  <>
                    {searchResult.matches.map((item, idx) => {
                      const isSelected = idx === clampedActiveIdx;
                      const firstPhone = item.phone
                        ? item.phone.split(/[\/,]/)[0].trim().replace(/[^0-9+*#]/g, '')
                        : '';
                      return (
                        <div
                          key={item.id}
                          id={`eh-search-opt-${idx}`}
                          role="option"
                          aria-selected={isSelected}
                          className={`rx-anchored-row${isSelected ? ' is-active' : ''}`}
                          onMouseEnter={() => setActiveIdx(idx)}
                          onClick={(e) => {
                            if (e.target.closest('[data-anchored-phone]')) return;
                            handleSelectResult(item);
                          }}
                        >
                          <span className="rx-anchored-badge">{item.catLabel}</span>
                          <span className="rx-anchored-row-main">
                            <span className="rx-anchored-row-title">
                              {renderHighlightedText(item.title, trimmedQuery)}
                            </span>
                            {item.subtitle && (
                              <span className="rx-anchored-row-sub">
                                {renderHighlightedText(item.subtitle, trimmedQuery)}
                              </span>
                            )}
                          </span>
                          {item.badge && (
                            <span dir="ltr" className="rx-anchored-meta-badge">
                              {renderHighlightedText(item.badge, trimmedQuery)}
                            </span>
                          )}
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
                    })}
                    {searchResult.hasMore && (
                      <button
                        type="button"
                        className="rx-anchored-load-more"
                        onClick={() =>
                          setResultLimit((prev) => prev + DEFAULT_SEARCH_LIMIT)
                        }
                      >
                        הצג עוד ({searchResult.totalCount - searchResult.matches.length} נוספות)
                      </button>
                    )}
                  </>
                )}
              </div>

              <div className="rx-anchored-footer">
                <span className="rx-anchored-status">
                  {formatSearchCount(searchResult.totalCount)}
                </span>
                <span className="rx-anchored-hints hidden sm:inline-flex" dir="rtl">
                  <span>ניווט: ↑↓</span>
                  <span aria-hidden="true">·</span>
                  <span>פתיחה: Enter</span>
                  <span aria-hidden="true">·</span>
                  <span>סגירה: Esc</span>
                </span>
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

      {/* Fixed Native-Style Mobile Bottom Navigation (<768px only, RTL: בית | לוח טיפולים | [חיפוש] | ביקורות | עוד) */}
      {!isKeyboardOpen && (
        <nav id="eh-mobile-bottom-nav" className="eh-mobile-bottom-nav no-print" aria-label="ניווט תחתון">
          <button
            type="button"
            className={`eh-mobile-nav-item${topSection === 'home' && !isMoreOpen && !isMobileSearchOpen ? ' is-active' : ''}`}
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
            className={`eh-mobile-nav-item${topSection === 'schedule' && !isMoreOpen && !isMobileSearchOpen ? ' is-active' : ''}`}
            aria-current={topSection === 'schedule' ? 'page' : undefined}
            onClick={() => navigateFromMobileNav('schedule')}
          >
            <svg className="eh-mobile-nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
              <path d="M8 3v3.5M16 3v3.5M3.5 10h17" />
              <path d="M8.5 14.5h2M13.5 14.5h2M8.5 17.5h2" />
            </svg>
            <span className="eh-mobile-nav-label">לוח טיפולים</span>
          </button>

          <button
            type="button"
            id="mobile-nav-search-btn"
            className={`eh-mobile-nav-item eh-mobile-nav-search-item${isMobileSearchOpen ? ' is-active' : ''}`}
            aria-label="חיפוש במערכת"
            aria-expanded={isMobileSearchOpen}
            onClick={() => (isMobileSearchOpen ? closeMobileSearch() : openMobileSearch())}
          >
            <span className="eh-mobile-search-badge" aria-hidden="true">
              <svg className="eh-mobile-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="7" />
                <line x1="20" y1="20" x2="16.2" y2="16.2" />
              </svg>
            </span>
          </button>

          <button
            type="button"
            className={`eh-mobile-nav-item${topSection === 'inspections' && !isMoreOpen && !isMobileSearchOpen ? ' is-active' : ''}`}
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
            className={`eh-mobile-nav-item${!isMobileSearchOpen && (isMoreOpen || MOBILE_MORE_ITEMS.some((m) => m.id === topSection)) ? ' is-active' : ''}`}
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
