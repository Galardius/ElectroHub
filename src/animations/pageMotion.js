import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const DEFAULT_CONFIG = {
  distance: 22,
  direction: 'vertical',
  duration: 0.36,
  ease: 'power3.out',
  blur: 0,
  stagger: 0.035,
  threshold: 0.1,
};

let activeTween = null;

/**
 * Animates a view container's direct visible children using the React Bits
 * AnimatedContent GSAP signature (vertical slide, power3.out, staggered children).
 */
export function animatePageView(sectionEl, overrides = {}) {
  if (!sectionEl) return;

  if (
    document.documentElement.classList.contains('eh-reduced-motion') ||
    (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  ) {
    return;
  }

  const cfg = { ...DEFAULT_CONFIG, ...overrides };

  if (activeTween) {
    activeTween.kill();
    activeTween = null;
  }

  // Pick direct visible children; if the section wraps a single root (like view-home), animate its children
  let targets = Array.from(sectionEl.children).filter((child) => {
    if (child.classList.contains('hidden')) return false;
    return window.getComputedStyle(child).display !== 'none';
  });

  if (targets.length === 1 && targets[0].id === 'home-react-root' && targets[0].firstElementChild) {
    const inner = Array.from(targets[0].firstElementChild.children).filter(
      (c) => !c.classList.contains('hidden') && window.getComputedStyle(c).display !== 'none'
    );
    if (inner.length) targets = inner;
  }

  if (!targets.length) return;

  const axis = cfg.direction === 'horizontal' ? 'x' : 'y';

  gsap.killTweensOf(targets);

  activeTween = gsap.fromTo(
    targets,
    {
      [axis]: cfg.distance,
      opacity: 0,
      ...(cfg.blur > 0 ? { filter: `blur(${cfg.blur}px)` } : {}),
    },
    {
      [axis]: 0,
      opacity: 1,
      ...(cfg.blur > 0 ? { filter: 'blur(0px)' } : {}),
      duration: cfg.duration,
      ease: cfg.ease,
      stagger: cfg.stagger,
      clearProps: 'transform,opacity,filter',
      overwrite: 'auto',
    }
  );
}

window.EH_ANIMATE_VIEW = animatePageView;

// Animate the initially visible view once the module finishes loading
requestAnimationFrame(() => {
  const initialView = document.querySelector('#workspace-views > section:not(.hidden)');
  if (initialView) {
    animatePageView(initialView);
  }
});
