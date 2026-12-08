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

function readAccentHex() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return '#FF5500';
  const val = getComputedStyle(document.documentElement).getPropertyValue('--eh-accent').trim();
  return /^#[0-9A-Fa-f]{6}$/.test(val) ? val : '#FF5500';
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

export default function HomeScreen() {
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : true
  );
  const [accentHex, setAccentHex] = useState(() => readAccentHex());
  const [webglReady, setWebglReady] = useState(() => detectWebGL());
  const [focusIdx, setFocusIdx] = useState(0);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const html = document.documentElement;
    const syncTokens = () => {
      setIsDark(html.classList.contains('dark'));
      setAccentHex(readAccentHex());
    };
    syncTokens();

    const observer = new MutationObserver(syncTokens);
    observer.observe(html, { attributes: true, attributeFilter: ['class', 'style'] });
    return () => observer.disconnect();
  }, []);

  const content =
    typeof window !== 'undefined' && window.ELECTROHUB_CONTENT
      ? window.ELECTROHUB_CONTENT
      : {
          header: { brandPrefix: 'Electro', brandAccent: 'Hub' },
          landing: { eyebrow: '', title: '', telemetry: [] },
          focusSlides: [],
          navTree: [],
          itemsByPath: {},
        };

  const operationalCards = useMemo(
    () => (content.navTree || []).filter((node) => node.id !== 'home' && node.id !== 'settings'),
    [content.navTree]
  );

  const settingsNode = useMemo(
    () => (content.navTree || []).find((node) => node.id === 'settings') || null,
    [content.navTree]
  );

  const focusSlides = useMemo(
    () => (Array.isArray(content.focusSlides) ? content.focusSlides : []),
    [content.focusSlides]
  );

  useEffect(() => {
    if (focusSlides.length <= 1) return undefined;
    const id = window.setInterval(() => {
      setFocusIdx((prev) => (prev + 1) % focusSlides.length);
    }, 5500);
    return () => window.clearInterval(id);
  }, [focusSlides.length]);

  const activeSlide = focusSlides[focusIdx] || focusSlides[0] || null;
  const isExternalSlide = activeSlide?.tone === 'external';

  const logoFallback = (
    <img
      src="/electrohub-logo.svg"
      alt="ElectroHub"
      className="eh-home-logo-fallback"
    />
  );

  const handleBranchNavigate = (branchId) => {
    if (!branchId) return;
    if (typeof window !== 'undefined' && typeof window.navigateTo === 'function') {
      window.navigateTo(branchId);
    } else if (typeof window !== 'undefined') {
      window.location.hash = branchId;
    }
  };

  const landing = content.landing || {};
  const telemetry = Array.isArray(landing.telemetry) ? landing.telemetry : [];

  return (
    <div className="eh-home-flow">
      {/* 1. Split Hero Stage */}
      <section className="eh-hero-stage eh-chamfer-panel eh-iso-grid" aria-label="מסך ראשי">
        <div className="eh-hero-grid">
          {/* Right Column (RTL): Copy & Chamfered CTAs */}
          <div className="eh-hero-copy">
            {landing.eyebrow && (
              <span className="eh-home-eyebrow">
                <span className="eh-home-eyebrow-dot" aria-hidden="true" />
                <span>{landing.eyebrow}</span>
              </span>
            )}

            <h1 className="eh-hero-title">
              {landing.titleLine1 ? (
                <>
                  <span>{landing.titleLine1}</span>
                  <br />
                  <span className="eh-hero-title-accent">{landing.titleAccent}</span>
                  <br />
                  <span>{landing.titleLine3}</span>
                </>
              ) : (
                landing.title
              )}
            </h1>

            {landing.subtitle && (
              <p className="eh-hero-subtitle">{landing.subtitle}</p>
            )}

            <div className="eh-hero-actions">
              {landing.primaryCta?.label && (
                <button
                  type="button"
                  className="eh-chamfer-btn eh-cta-primary"
                  onClick={() => handleBranchNavigate(landing.primaryCta.path)}
                >
                  {landing.primaryCta.label}
                </button>
              )}
              {landing.secondaryCta?.label && (
                <button
                  type="button"
                  className="eh-chamfer-btn eh-cta-secondary"
                  onClick={() => handleBranchNavigate(landing.secondaryCta.path)}
                >
                  {landing.secondaryCta.label}
                </button>
              )}
            </div>
          </div>

          {/* Left Column (RTL): Live WebGL ElectricLogo Stage */}
          <div className="eh-hero-visual">
            <div className="eh-logo-card eh-chamfer-panel" aria-label="ElectroHub">
              <div className="eh-logo-canvas-wrap">
                {webglReady ? (
                  <LogoErrorBoundary fallback={logoFallback}>
                    <ElectricLogo
                      arcs={1}
                      bend={0.55}
                      color="#FFE4C4"
                      crackle={1.4}
                      glowColor={accentHex}
                      intensity={1.15}
                      interactive
                      scale={0.72}
                      speed={2.2}
                      src="/electrohub-logo.svg"
                      strands={4}
                      theme={isDark ? 'dark' : 'light'}
                      onContextLost={() => setWebglReady(false)}
                    />
                  </LogoErrorBoundary>
                ) : (
                  logoFallback
                )}
              </div>

              {(landing.stageBadge || landing.stageYear) && (
                <div className="eh-logo-stage-footer">
                  <span className="eh-logo-stage-badge" dir="ltr">
                    {landing.stageBadge}
                  </span>
                  <span className="eh-logo-stage-year" dir="ltr">
                    {landing.stageYear}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="eh-divider eh-divider--animated" aria-hidden="true" />

      {/* 2. Weekly Treatment Focus Carousel */}
      {activeSlide && (
        <section className="eh-home-section" aria-label="פוקוס טיפולים שבועי">
          <div className="eh-section-header">
            <h2 className="eh-section-heading">
              {landing.focusTitle}{' '}
              <span className="eh-section-heading-accent">{landing.focusHighlight}</span>
            </h2>
            <span className="eh-section-meta" dir="ltr">
              {String(focusIdx + 1).padStart(2, '0')} / {String(focusSlides.length).padStart(2, '0')}
            </span>
          </div>

          <div className="eh-shell">
            <div
              role="button"
              tabIndex={0}
              className={`eh-focus-card eh-chamfer-card ${isExternalSlide ? 'is-external' : 'is-accent'}`}
              onClick={() => handleBranchNavigate(activeSlide.targetPath || 'schedule')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleBranchNavigate(activeSlide.targetPath || 'schedule');
                }
              }}
            >
              <div className="eh-focus-top">
                <span className={`eh-focus-badge ${isExternalSlide ? 'is-external' : 'is-accent'}`}>
                  <span className="eh-focus-badge-dot" aria-hidden="true" />
                  <span>{activeSlide.label}</span>
                </span>
                <span className="eh-focus-link">
                  <span>{landing.focusActionLabel}</span>
                  <span className="material-symbols-outlined" aria-hidden="true">
                    arrow_back
                  </span>
                </span>
              </div>

              <div className="eh-focus-body">
                <h3 className="eh-focus-title">{activeSlide.title}</h3>
                <p className="eh-focus-desc">{activeSlide.desc}</p>
              </div>

              <div className="eh-focus-footer">
                <div className="eh-focus-progress-track">
                  <div
                    className={`eh-focus-progress-fill ${isExternalSlide ? 'is-external' : 'is-accent'}`}
                    style={{
                      width: `${((focusIdx + 1) / Math.max(focusSlides.length, 1)) * 100}%`,
                    }}
                  />
                </div>

                <div
                  className="eh-focus-controls"
                  onClick={(e) => e.stopPropagation()}
                  onKeyDown={(e) => e.stopPropagation()}
                >
                  {focusSlides.map((slide, idx) => {
                    const active = idx === focusIdx;
                    const slideExternal = slide.tone === 'external';
                    return (
                      <button
                        key={slide.title}
                        type="button"
                        dir="ltr"
                        aria-label={`שקף ${idx + 1}: ${slide.title}`}
                        aria-pressed={active}
                        className={`eh-focus-dot-btn ${
                          active ? (slideExternal ? 'is-active-external' : 'is-active-accent') : ''
                        }`}
                        onClick={() => setFocusIdx(idx)}
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 3. System Modules (Symmetrical 3x2 Grid + Utility Settings Row) & Telemetry */}
      <section className="eh-home-section" aria-label="מודולי המערכת">
        <div className="eh-section-header">
          <h2 className="eh-section-heading">
            {landing.modulesTitle}{' '}
            <span className="eh-section-heading-accent">{landing.modulesHighlight}</span>
          </h2>

          <span className="eh-section-meta">
            {operationalCards.length} מודולים פעילים
          </span>
        </div>

        <div className="eh-modules-panel eh-chamfer-panel">
          <div className="eh-home-nav-grid" role="navigation" aria-label="ניווט מהיר">
            {operationalCards.map((node) => (
              <button
                key={node.id}
                type="button"
                className="eh-home-card eh-chamfer-card"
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
                  <span
                    className="material-symbols-outlined eh-home-card-arrow"
                    aria-hidden="true"
                  >
                    arrow_back
                  </span>
                </div>

                <div className="eh-home-card-text">
                  <span className="eh-home-card-label">{node.label}</span>
                  {node.subtitle && (
                    <span className="eh-home-card-sub">{node.subtitle}</span>
                  )}
                </div>
              </button>
            ))}
          </div>

          {settingsNode && (
            <button
              type="button"
              className="eh-settings-strip eh-chamfer-card"
              onClick={() => handleBranchNavigate(settingsNode.id)}
            >
              <div className="eh-settings-strip-start">
                <span className="material-symbols-outlined eh-home-card-icon" aria-hidden="true">
                  {settingsNode.icon || 'settings'}
                </span>
                <div className="eh-home-card-text">
                  <span className="eh-home-card-label">{settingsNode.label}</span>
                  {settingsNode.subtitle && (
                    <span className="eh-home-card-sub">{settingsNode.subtitle}</span>
                  )}
                </div>
              </div>
              <span className="material-symbols-outlined eh-home-card-arrow" aria-hidden="true">
                arrow_back
              </span>
            </button>
          )}

          {telemetry.length > 0 && (
            <div className="eh-telemetry-strip" aria-label="נתוני מערכת אמיתיים">
              {telemetry.map((item) => (
                <div key={item.label} className="eh-telemetry-cell">
                  <span dir="ltr" className="eh-telemetry-value">
                    {item.value}
                  </span>
                  <span className="eh-telemetry-label">{item.label}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
