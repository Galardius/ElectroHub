import { useEffect, useMemo, useState } from 'react';
import './HomeScreen.css';

/** Reactor pod order: right column (RTL) then left column. */
const POD_ORDER = ['schedule', 'equipment', 'inspections', 'faults', 'contacts', 'documents'];

const EMPTY_CONTENT = {
  header: {},
  landing: { telemetry: [] },
  focusSlides: [],
  navTree: [],
  itemsByPath: {},
};

/** Curved connector arms in 1200x460 viewBox, mirrored for RTL. */
const ARMS = [
  { d: 'M 675 205 C 745 205, 760 75, 845 75', tone: 'a', alt: false },
  { d: 'M 695 230 C 750 230, 790 230, 845 230', tone: 'b', alt: true },
  { d: 'M 675 255 C 745 255, 760 385, 845 385', tone: 'b', alt: false },
  { d: 'M 525 205 C 455 205, 440 75, 355 75', tone: 'a', alt: true },
  { d: 'M 505 230 C 450 230, 410 230, 355 230', tone: 'b', alt: false },
  { d: 'M 525 255 C 455 255, 440 385, 355 385', tone: 'a', alt: true },
];

function selectTab(tabId) {
  if (!tabId || typeof window === 'undefined') return;
  if (typeof window.selectReactorTab === 'function') {
    window.selectReactorTab(tabId);
  } else if (typeof window.navigateTo === 'function') {
    window.navigateTo(tabId);
  } else {
    window.location.hash = tabId;
  }
}

function navigate(path) {
  if (!path || typeof window === 'undefined') return;
  if (typeof window.navigateTo === 'function') window.navigateTo(path);
  else window.location.hash = path;
}

export default function HomeScreen() {
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : true
  );
  const [activeTab, setActiveTab] = useState(() =>
    typeof window !== 'undefined' && window.__reactorActiveTab ? window.__reactorActiveTab : 'schedule'
  );
  const [focusIdx, setFocusIdx] = useState(0);
  const [query, setQuery] = useState('');

  const content =
    typeof window !== 'undefined' && window.ELECTROHUB_CONTENT ? window.ELECTROHUB_CONTENT : EMPTY_CONTENT;
  const landing = content.landing || {};
  const header = content.header || {};
  const telemetry = Array.isArray(landing.telemetry) ? landing.telemetry : [];
  const focusSlides = Array.isArray(content.focusSlides) ? content.focusSlides : [];
  const activeSlide = focusSlides[focusIdx] || focusSlides[0] || null;

  // Keep the theme toggle in sync with the site-wide mechanism (localStorage via window.toggleTheme).
  useEffect(() => {
    const html = document.documentElement;
    const sync = () => setIsDark(html.classList.contains('dark'));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(html, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  // Keep the highlighted pod synced with the embedded workspace tab below the Reactor.
  useEffect(() => {
    const onTabChange = (e) => {
      if (e?.detail?.tab) setActiveTab(e.detail.tab);
    };
    window.addEventListener('eh-reactor-tab-change', onTabChange);
    if (window.__reactorActiveTab) setActiveTab(window.__reactorActiveTab);
    return () => window.removeEventListener('eh-reactor-tab-change', onTabChange);
  }, []);

  // Rotate weekly focus slide (disabled under reduced motion).
  useEffect(() => {
    if (focusSlides.length <= 1) return undefined;
    const reduced =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.classList.contains('eh-reduced-motion');
    if (reduced) return undefined;
    const id = window.setInterval(() => setFocusIdx((p) => (p + 1) % focusSlides.length), 5500);
    return () => window.clearInterval(id);
  }, [focusSlides.length]);

  const pods = useMemo(() => {
    const byId = new Map((content.navTree || []).map((n) => [n.id, n]));
    return POD_ORDER.map((id) => byId.get(id)).filter(Boolean);
  }, [content.navTree]);

  const settingsNode = useMemo(
    () => (content.navTree || []).find((n) => n.id === 'settings') || null,
    [content.navTree]
  );

  const toggleTheme = () => {
    if (typeof window.toggleTheme === 'function') {
      window.toggleTheme();
    } else {
      const next = document.documentElement.classList.toggle('dark');
      try {
        localStorage.setItem('electrohub_theme', next ? 'dark' : 'light');
      } catch {}
    }
  };

  const openSearch = (value = '') => {
    if (typeof window.openSmartSearch === 'function') window.openSmartSearch(value);
  };

  const primaryTelemetry = telemetry[0] || null;
  const secondaryTelemetry = telemetry[1] || null;
  const isExternalFocus = activeSlide?.tone === 'external';
  const focusPath = activeSlide?.targetPath || 'schedule';

  const renderPod = (node, orderIdx) => {
    const tone = orderIdx % 2 === 0 ? 'a' : 'b';
    const isSelected = activeTab === node.id;
    return (
      <button
        key={node.id}
        type="button"
        data-tab={node.id}
        aria-pressed={isSelected}
        className={`rx-pod rx-tone-${tone}${isSelected ? ' is-active' : ''}`}
        onClick={() => {
          setActiveTab(node.id);
          selectTab(node.id);
        }}
      >
        <span className="rx-pod-top">
          <span className="rx-pod-code" dir="ltr">
            {String(orderIdx + 1).padStart(2, '0')} // {node.id.toUpperCase()}
          </span>
          {node.icon && (
            <span className="material-symbols-outlined rx-pod-icon" aria-hidden="true">
              {node.icon}
            </span>
          )}
        </span>
        <span className="rx-pod-title">{node.label}</span>
        {node.subtitle && <span className="rx-pod-sub">{node.subtitle}</span>}
      </button>
    );
  };

  const rightPods = pods.slice(0, 3);
  const leftPods = pods.slice(3, 6);

  return (
    <div className="rx-root">
      <header className="rx-header">
        <div className="rx-utility">
          <button
            type="button"
            className="rx-icon-btn"
            onClick={() => typeof window.toggleDrawer === 'function' && window.toggleDrawer()}
            aria-label="פתח תפריט ניווט"
            title="תפריט ניווט"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              menu
            </span>
          </button>

          {settingsNode && (
            <button
              type="button"
              className="rx-icon-btn"
              onClick={() => navigate(settingsNode.id)}
              aria-label={settingsNode.label}
              title={settingsNode.label}
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                {settingsNode.icon || 'settings'}
              </span>
            </button>
          )}

          <button
            type="button"
            className="rx-chip"
            onClick={toggleTheme}
            aria-label="החלף מצב בהיר או כהה"
            aria-pressed={isDark}
          >
            <span className="rx-chip-dot" aria-hidden="true" />
            <span className="material-symbols-outlined rx-chip-icon" aria-hidden="true">
              {isDark ? 'dark_mode' : 'light_mode'}
            </span>
            <span className="rx-chip-label" dir="ltr">
              {isDark ? 'DARK' : 'LIGHT'}
            </span>
          </button>

          <div className="rx-chip rx-clock-pill" aria-label="שעה נוכחית">
            <span className="rx-clock-dot" aria-hidden="true" />
            <span id="rx-clock" className="rx-clock-val" dir="ltr">
              {new Date().toLocaleTimeString('he-IL', { hour: '2-digit', minute: '2-digit', hour12: false })}
            </span>
          </div>
        </div>

        <div className="rx-heading">
          <h1 className="rx-title">
            {landing.titleLine1 ? (
              <>
                {landing.titleLine1} <span className="rx-title-accent">{landing.titleAccent}</span>{' '}
                {landing.titleLine3}
              </>
            ) : (
              landing.title
            )}
          </h1>
          {(header.unit || header.hospital) && (
            <p className="rx-subtitle">{[header.unit, header.hospital].filter(Boolean).join(' | ')}</p>
          )}
        </div>

        <div className="rx-search">
          <span className="material-symbols-outlined rx-search-icon" aria-hidden="true">
            search
          </span>
          <input
            id="rx-search"
            type="search"
            autoComplete="off"
            value={query}
            placeholder="חיפוש מהיר בציוד, תקלות, ספקים ומסמכים..."
            aria-label="חיפוש מהיר"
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
              if (e.key === 'Enter') openSearch('');
            }}
          />
          <kbd className="rx-kbd" dir="ltr">
            CTRL+K
          </kbd>
        </div>
      </header>

      <div className="rx-cockpit" role="region" aria-label="לוח בקרה ראשי">
        <svg
          className="rx-arms"
          viewBox="0 0 1200 460"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {ARMS.map((arm) => (
            <g key={arm.d}>
              <path d={arm.d} className="rx-arm-base" />
              <path
                d={arm.d}
                className={`rx-arm-pulse rx-stroke-${arm.tone} ${arm.alt ? 'silk-pulse-alt' : 'silk-pulse'}`}
              />
            </g>
          ))}
        </svg>

        <div className="rx-grid">
          <div className="rx-col">{rightPods.map((n, i) => renderPod(n, i))}</div>

          <div className="rx-center">
            <div className="rx-dial">
              <svg viewBox="0 0 260 260" fill="none" aria-hidden="true">
                <circle cx="130" cy="130" r="118" className="rx-ring rx-ring-outer rx-ring-cw" />
                <circle cx="130" cy="130" r="98" className="rx-ring rx-ring-mid rx-ring-ccw" />
                <circle cx="130" cy="130" r="82" className="rx-ring rx-ring-core" />
              </svg>
              <div className="rx-dial-body">
                {primaryTelemetry && (
                  <>
                    <span className="rx-dial-kicker">{primaryTelemetry.label}</span>
                    <span className="rx-dial-value" dir="ltr">
                      {primaryTelemetry.value}
                    </span>
                  </>
                )}
                {secondaryTelemetry && (
                  <span className="rx-dial-meta">
                    <span dir="ltr">{secondaryTelemetry.value}</span> {secondaryTelemetry.label}
                  </span>
                )}
                {activeSlide && (
                  <button
                    type="button"
                    className={`rx-dial-focus ${isExternalFocus ? 'is-external' : 'is-accent'}`}
                    onClick={() => {
                      setActiveTab(focusPath);
                      selectTab(focusPath);
                    }}
                    title={`${activeSlide.label} — ${activeSlide.title}: ${activeSlide.desc}`}
                  >
                    {activeSlide.title}
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="rx-col">{leftPods.map((n, i) => renderPod(n, i + 3))}</div>
        </div>
      </div>
    </div>
  );
}
