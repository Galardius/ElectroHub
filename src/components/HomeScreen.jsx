import { Component, useEffect, useMemo, useState } from 'react';
import ElectricLogo from './ElectricLogo.jsx';
import './HomeScreen.css';

function detectWebGL() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

class LogoErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function getBranchBadgeCount(node, itemsByPath) {
  if (Array.isArray(node.children) && node.children.length > 0) {
    return node.children.length;
  }
  const items = itemsByPath?.[node.id];
  if (Array.isArray(items) && items.length > 0) {
    return items.length;
  }
  return null;
}

export default function HomeScreen() {
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : true
  );
  const [webglReady] = useState(() => detectWebGL());

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const html = document.documentElement;
    const syncTheme = () => setIsDark(html.classList.contains('dark'));
    syncTheme();

    const observer = new MutationObserver(syncTheme);
    observer.observe(html, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const content =
    typeof window !== 'undefined' && window.ELECTROHUB_CONTENT
      ? window.ELECTROHUB_CONTENT
      : {
          header: { brandPrefix: 'Electro', brandAccent: 'Hub' },
          landing: { eyebrow: '', title: '' },
          navTree: [],
          itemsByPath: {},
        };

  const navCards = useMemo(
    () => (content.navTree || []).filter((node) => node.id !== 'home'),
    [content.navTree]
  );

  const metrics = useMemo(() => {
    const equipmentNode = (content.navTree || []).find((n) => n.id === 'equipment');
    const equipmentCount = Array.isArray(equipmentNode?.children) ? equipmentNode.children.length : 0;
    const contactsCount = Array.isArray(content.itemsByPath?.contacts)
      ? content.itemsByPath.contacts.length
      : 0;
    const scheduleNode = (content.navTree || []).find((n) => n.id === 'schedule');
    const scheduleWeeks = Array.isArray(scheduleNode?.children) ? scheduleNode.children.length : 0;

    return {
      branches: navCards.length,
      equipment: equipmentCount,
      contacts: contactsCount,
      weeks: scheduleWeeks,
    };
  }, [content.navTree, content.itemsByPath, navCards.length]);

  const logoFallback = (
    <img
      src="/electrohub-logo.svg"
      alt="ElectroHub"
      className="eh-home-logo-fallback"
    />
  );

  const handleBranchNavigate = (branchId) => {
    if (typeof window !== 'undefined' && typeof window.navigateTo === 'function') {
      window.navigateTo(branchId);
    } else if (typeof window !== 'undefined') {
      window.location.hash = branchId;
    }
  };

  return (
    <div className="eh-home-shell">
      <div className="eh-home-hero">
        <div className="eh-home-logo-stage" aria-label="ElectroHub">
          {webglReady ? (
            <LogoErrorBoundary fallback={logoFallback}>
              <ElectricLogo
                arcs={1}
                bend={0.55}
                color="#FFE4C4"
                crackle={1.4}
                glowColor="#FF5500"
                intensity={1.15}
                interactive
                scale={0.68}
                speed={2.2}
                src="/electrohub-logo.svg"
                strands={4}
                theme={isDark ? 'dark' : 'light'}
              />
            </LogoErrorBoundary>
          ) : (
            logoFallback
          )}
        </div>

        {(content.header?.brandPrefix || content.header?.brandAccent) && (
          <div className="eh-home-wordmark" dir="ltr">
            <span>{content.header?.brandPrefix}</span>
            <span className="eh-home-wordmark-accent">{content.header?.brandAccent}</span>
          </div>
        )}

        {content.landing?.eyebrow && (
          <span className="eh-home-eyebrow">
            <span className="eh-home-eyebrow-dot" aria-hidden="true" />
            <span>{content.landing.eyebrow}</span>
          </span>
        )}

        {content.landing?.title && (
          <h1 className="eh-home-title">{content.landing.title}</h1>
        )}

        <div className="eh-home-telemetry" aria-label="סיכום מערכות פעילות">
          <div className="eh-home-metric">
            <span className="eh-home-metric-value" dir="ltr">
              {String(metrics.equipment).padStart(2, '0')}
            </span>
            <span className="eh-home-metric-label">קטגוריות ציוד</span>
          </div>

          <div className="eh-home-metric">
            <span className="eh-home-metric-value" dir="ltr">
              {String(metrics.weeks).padStart(2, '0')}
            </span>
            <span className="eh-home-metric-label">שבועות מחזור טיפול</span>
          </div>

          <div className="eh-home-metric">
            <span className="eh-home-metric-value eh-home-metric-value--external" dir="ltr">
              {String(metrics.contacts).padStart(2, '0')}
            </span>
            <span className="eh-home-metric-label">ספקים וגורמי חוץ</span>
          </div>
        </div>
      </div>

      <div className="eh-divider eh-divider--animated" aria-hidden="true" />

      <div className="eh-home-nav-section">
        <div className="eh-home-nav-grid" role="navigation" aria-label="ניווט מהיר">
          {navCards.map((node) => {
            const count = getBranchBadgeCount(node, content.itemsByPath);
            return (
              <button
                key={node.id}
                type="button"
                className="eh-home-card"
                onClick={() => handleBranchNavigate(node.id)}
              >
                <div className="eh-home-card-top">
                  {node.icon ? (
                    <span
                      className="material-symbols-outlined eh-home-card-icon"
                      aria-hidden="true"
                    >
                      {node.icon}
                    </span>
                  ) : (
                    <span aria-hidden="true" />
                  )}

                  {count !== null && (
                    <span className="eh-home-card-count" dir="ltr">
                      {String(count).padStart(2, '0')}
                    </span>
                  )}
                </div>

                <div className="eh-home-card-bottom">
                  <span className="eh-home-card-label">{node.label}</span>
                  <span
                    className="material-symbols-outlined eh-home-card-arrow"
                    aria-hidden="true"
                  >
                    arrow_back
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
