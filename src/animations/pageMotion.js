import { gsap } from 'gsap';

const DEFAULT_CONFIG = {
  distance: 8,
  exitDistance: -6,
  direction: 'vertical',
  exitDuration: 0.1,
  duration: 0.22,
  ease: 'power2.out',
  exitEase: 'power2.in',
  stagger: 0.015,
};

let activeTween = null;
let transitionSeq = 0;

function isMotionReduced() {
  return (
    document.documentElement.classList.contains('eh-reduced-motion') ||
    (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  );
}

function readDurationSeconds(varName, fallbackSeconds) {
  if (typeof window === 'undefined' || typeof getComputedStyle !== 'function') return fallbackSeconds;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  if (!raw) return fallbackSeconds;
  if (raw.endsWith('ms')) {
    const n = parseFloat(raw);
    return Number.isFinite(n) ? Math.max(0, n / 1000) : fallbackSeconds;
  }
  if (raw.endsWith('s')) {
    const n = parseFloat(raw);
    return Number.isFinite(n) ? Math.max(0, n) : fallbackSeconds;
  }
  return fallbackSeconds;
}

function getRuntimeConfig(overrides = {}) {
  const uiSec = readDurationSeconds('--eh-dur-ui', DEFAULT_CONFIG.duration);
  const fastSec = readDurationSeconds('--eh-dur-fast', DEFAULT_CONFIG.exitDuration);
  return {
    ...DEFAULT_CONFIG,
    duration: Math.min(0.8, Math.max(0.05, uiSec * 0.78)),
    exitDuration: Math.min(0.4, Math.max(0.04, fastSec * 0.75)),
    ...overrides,
  };
}

/**
 * Animates an active dynamic content section into view with a subtle vertical
 * fade-in, keeping the persistent upper application shell completely stable.
 */
export function animatePageView(sectionEl, overrides = {}) {
  if (!sectionEl) return;
  if (isMotionReduced()) return;

  const cfg = getRuntimeConfig(overrides);

  if (activeTween) {
    activeTween.kill();
    activeTween = null;
  }

  const axis = cfg.direction === 'horizontal' ? 'x' : 'y';
  gsap.killTweensOf(sectionEl);

  activeTween = gsap.fromTo(
    sectionEl,
    {
      [axis]: cfg.distance,
      opacity: 0,
    },
    {
      [axis]: 0,
      opacity: 1,
      duration: cfg.duration,
      ease: cfg.ease,
      clearProps: 'transform,opacity',
      overwrite: 'auto',
      onComplete: () => {
        activeTween = null;
      },
    }
  );
}

/**
 * Smoothly transitions only the dynamic content region between outgoing and
 * incoming views: subtle fade-out of outgoing section, deterministic DOM swap,
 * then smooth fade-in of incoming section. Race-condition safe on rapid clicks.
 */
export function transitionPageView(outgoingEl, incomingEl, onSwap, overrides = {}) {
  const seq = ++transitionSeq;

  if (activeTween) {
    activeTween.kill();
    activeTween = null;
  }
  if (outgoingEl) gsap.killTweensOf(outgoingEl);
  if (incomingEl) gsap.killTweensOf(incomingEl);

  if (isMotionReduced() || !outgoingEl || !incomingEl || outgoingEl === incomingEl) {
    if (outgoingEl) gsap.set(outgoingEl, { clearProps: 'transform,opacity' });
    if (typeof onSwap === 'function') onSwap();
    if (!isMotionReduced() && incomingEl && outgoingEl !== incomingEl) {
      animatePageView(incomingEl, overrides);
    }
    return;
  }

  const cfg = getRuntimeConfig(overrides);
  const axis = cfg.direction === 'horizontal' ? 'x' : 'y';

  activeTween = gsap.to(outgoingEl, {
    opacity: 0,
    [axis]: cfg.exitDistance,
    duration: cfg.exitDuration,
    ease: cfg.exitEase,
    overwrite: 'auto',
    onComplete: () => {
      gsap.set(outgoingEl, { clearProps: 'transform,opacity' });
      if (seq !== transitionSeq) return;
      activeTween = null;
      if (typeof onSwap === 'function') onSwap();
      animatePageView(incomingEl, cfg);
    },
  });
}

window.EH_ANIMATE_VIEW = animatePageView;
window.EH_TRANSITION_VIEW = transitionPageView;

// Animate the initially visible view inside the dynamic content region once loaded
requestAnimationFrame(() => {
  const initialView = document.querySelector('#dynamic-content-region > section:not(.hidden)');
  if (initialView) {
    animatePageView(initialView);
  }
});
