import { useEffect, useRef, useState } from 'react';
import { ElectroHubLogo } from './HudVisuals.jsx';
import '../../features/home/HomeScreen.css';

function openSearch(value = '') {
  if (typeof window !== 'undefined' && typeof window.openSmartSearch === 'function') {
    window.openSmartSearch(value);
  }
}

export default function PersistentShellHeader() {
  const [query, setQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [isTabHidden, setIsTabHidden] = useState(false);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const onVisibility = () => {
      setIsTabHidden(document.visibilityState === 'hidden');
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  return (
    <div className={`rx-root rx-shell-header-root${isTabHidden ? ' rx-anims-paused' : ''}`}>
      <header className="rx-header">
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

        <div
          className={`rx-search${isSearchFocused ? ' is-focused' : ''}`}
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
            onFocus={() => setIsSearchFocused(true)}
            onBlur={() => setIsSearchFocused(false)}
            onChange={(e) => {
              const value = e.target.value;
              if (value.trim()) {
                setQuery('');
                openSearch(value);
              } else {
                setQuery(value);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') openSearch(query);
            }}
          />
          <kbd className="rx-kbd" dir="ltr">
            CTRL+K
          </kbd>
          <span className="rx-search-focus-line" aria-hidden="true" />
        </div>
      </header>
    </div>
  );
}
