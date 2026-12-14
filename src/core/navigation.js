/**
 * ElectroHub 3.0 — Floating Rounded Minimalist 8-Page Navigation Bar
 */

import { getCurrentPath } from './contentStore.js';

export const PRIMARY_NAV_PAGES = [
  { id: 'home', label: 'בית' },
  { id: 'schedule', label: 'לוח טיפולים' },
  { id: 'inspections', label: 'ביקורות ותחזוקה' },
  { id: 'equipment', label: 'ציוד ומכונות' },
  { id: 'faults', label: 'תקלות ופתרונות' },
  { id: 'contacts', label: 'אנשי קשר' },
  { id: 'documents', label: 'מסמכים' },
  { id: 'settings', label: 'הגדרות' },
];

let hudTabsInitialized = false;
let navigateHandler = null;

function moveHudHoverPill(btn) {
  const pill = document.getElementById('hoverPill');
  if (!pill || !btn) return;
  pill.style.opacity = '1';
  pill.style.left = `${btn.offsetLeft}px`;
  pill.style.width = `${btn.offsetWidth}px`;
}

export function hideHudHoverPill() {
  const pill = document.getElementById('hoverPill');
  if (pill) pill.style.opacity = '0';
}

export function updateHudActiveIndicator(scrollActiveIntoView = false) {
  const pill = document.getElementById('activePill');
  const container = document.getElementById('desktop-quick-nav');
  if (!pill || !container) return;

  const rootSection = getCurrentPath().split('/')[0];
  const activeBtn = document.getElementById(`hud-tab-${rootSection}`);
  if (!activeBtn) {
    pill.style.opacity = '0';
    return;
  }

  pill.style.opacity = '1';
  pill.style.left = `${activeBtn.offsetLeft}px`;
  pill.style.width = `${activeBtn.offsetWidth}px`;

  if (scrollActiveIntoView && typeof activeBtn.scrollIntoView === 'function') {
    activeBtn.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }
}

export function renderDesktopQuickNav() {
  const container = document.getElementById('desktop-quick-nav');
  if (!container) return;
  const rootSection = getCurrentPath().split('/')[0];

  if (!hudTabsInitialized) {
    hudTabsInitialized = true;
    PRIMARY_NAV_PAGES.forEach((page) => {
      const btn = document.createElement('button');
      btn.id = `hud-tab-${page.id}`;
      btn.type = 'button';
      btn.textContent = page.label;
      btn.className = 'hud-text-tab';
      btn.addEventListener('click', () => {
        if (typeof navigateHandler === 'function') {
          navigateHandler(page.id);
        } else if (typeof window.navigateTo === 'function') {
          window.navigateTo(page.id);
        }
      });
      btn.addEventListener('mouseenter', () => moveHudHoverPill(btn));
      container.appendChild(btn);
    });

    container.addEventListener('mouseleave', hideHudHoverPill);

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(() => updateHudActiveIndicator(false));
      ro.observe(container);
    }
    container.addEventListener('scroll', () => updateHudActiveIndicator(false), { passive: true });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => updateHudActiveIndicator(false)).catch(() => {});
    }
    window.addEventListener('eh-tokens-updated', () => {
      requestAnimationFrame(() => updateHudActiveIndicator(false));
    });
  }

  PRIMARY_NAV_PAGES.forEach((page) => {
    const el = document.getElementById(`hud-tab-${page.id}`);
    if (!el) return;
    const active = rootSection === page.id;
    el.classList.toggle('is-active', active);
    if (active) {
      el.setAttribute('aria-current', 'page');
    } else {
      el.removeAttribute('aria-current');
    }
  });

  requestAnimationFrame(() => updateHudActiveIndicator(true));
}

export function initFloatingNav({ onNavigate } = {}) {
  if (typeof onNavigate === 'function') {
    navigateHandler = onNavigate;
  }
  renderDesktopQuickNav();
}
