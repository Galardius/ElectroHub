/**
 * ElectroHub 3.0 — Hash Router, View Transition Orchestrator & Dynamic Branch Renderer
 */

import {
  esc,
  formatDateOnly,
  splitBranchTitle,
  formatTechnicalMeta,
  renderPhoneChips,
} from '../shared/utils/formatters.js';
import {
  getContent,
  PATH_MAP,
  REACTOR_TABS,
  getCurrentPath,
  setCurrentPath,
  expandedBranches,
} from './contentStore.js';
import { renderDesktopQuickNav } from './navigation.js';
import { renderDrawerTree, isDrawerOpen, toggleDrawer } from './drawer.js';
import { closeBellDropdown } from './notifications.js';

const VIEW_IDS = [
  'view-home',
  'view-schedule',
  'view-equipment',
  'view-faults',
  'view-contacts',
  'view-documents',
  'view-inspections',
  'view-branch',
  'view-settings',
];

let currentVisibleViewEl = null;
let initialized = false;
let pendingNavTarget = null;
let routeCallbacks = {
  onRouteAfterSwap: null,
};

function renderBreadcrumbs(path) {
  const contextNav = document.getElementById('branch-context-nav');
  const trailEl = document.getElementById('breadcrumb-trail');
  if (!contextNav || !trailEl) return;

  // Show compact contextual breadcrumbs ONLY inside nested routes (e.g., equipment/elevators)
  if (!path || !path.includes('/') || !PATH_MAP[path]) {
    trailEl.innerHTML = '';
    contextNav.classList.add('hidden');
    return;
  }

  contextNav.classList.remove('hidden');
  const segments = PATH_MAP[path].trail || [];
  const sepSvg =
    '<span class="breadcrumb-sep" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg></span>';

  trailEl.innerHTML = `<ol class="breadcrumb-list">${segments
    .map((seg, idx) => {
      const isLast = idx === segments.length - 1;
      if (isLast) {
        return `<li class="breadcrumb-item"><span class="breadcrumb-current" aria-current="page">${esc(seg.label)}</span></li>`;
      }
      return `<li class="breadcrumb-item"><a href="#${esc(seg.path)}" data-nav-path="${esc(seg.path)}" class="breadcrumb-link"><span>${esc(seg.label)}</span></a>${sepSvg}</li>`;
    })
    .join('')}</ol>`;
}

function prepareBranchView(path) {
  if (path === 'home' || REACTOR_TABS.includes(path) || path === 'settings') return;
  const content = getContent();
  const entry = PATH_MAP[path];
  if (!entry) return;

  const titleEl = document.getElementById('branch-title');
  const subEl = document.getElementById('branch-subtitle');
  if (titleEl) titleEl.textContent = entry.node.label;
  if (subEl) {
    subEl.textContent = '';
    subEl.classList.add('hidden');
  }

  // Render child branches if any
  const childrenGrid = document.getElementById('branch-children-grid');
  const children = entry.node.children || [];
  if (childrenGrid) {
    if (children.length) {
      childrenGrid.classList.remove('hidden');
      childrenGrid.classList.add('grid');
      childrenGrid.innerHTML = children
        .map((ch) => {
          const childPath = `${path}/${ch.id}`;
          return `
            <button type="button" data-nav-path="${esc(childPath)}" class="eh-card eh-card-interactive min-h-[52px] px-4 py-3.5 flex items-center justify-between gap-3 text-right">
              <span class="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">${esc(ch.label)}</span>
              <span class="material-symbols-outlined text-[18px] text-racing shrink-0" aria-hidden="true">chevron_left</span>
            </button>
          `;
        })
        .join('');
    } else {
      childrenGrid.classList.add('hidden');
      childrenGrid.classList.remove('grid');
      childrenGrid.innerHTML = '';
    }
  }

  // Render items from content.js itemsByPath (Reference Elevators & Sub-Branches)
  const itemsGrid = document.getElementById('branch-items-grid');
  if (!itemsGrid) return;
  const items = (content.itemsByPath && content.itemsByPath[path]) || [];

  if (!items.length && !children.length) {
    itemsGrid.innerHTML = `
      <div class="col-span-full eh-empty-state">
        <span class="eh-mono-badge w-11 h-11"><span class="material-symbols-outlined text-[22px]" aria-hidden="true">inventory_2</span></span>
        <div class="flex flex-col gap-1">
          <h2 class="font-title text-headline-md text-light-on-surface dark:text-dark-on-surface">אין רשומות מתועדות עדיין</h2>
          <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">כאשר יוזנו נתוני אמת לענף זה הם יופיעו כאן אוטומטית.</p>
        </div>
        <div class="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button type="button" data-nav-back="true" class="eh-btn-secondary">חזרה אחורה</button>
          ${path.includes('autoclave') ? '<button type="button" data-nav-path="inspections" class="eh-btn-primary">מעבר לטופס ביקורת</button>' : ''}
        </div>
      </div>
    `;
  } else {
    itemsGrid.innerHTML = items
      .map((item, idx) => {
        const parsed = splitBranchTitle(item.title);
        const phoneChipsHtml = renderPhoneChips(item.phone, parsed.title);
        const linkHtml = item.url
          ? `<a href="${esc(item.url)}" target="_blank" rel="noopener" class="eh-btn-secondary"><span class="material-symbols-outlined text-[17px]" aria-hidden="true">open_in_new</span><span>פתח קישור</span></a>`
          : '';
        const hasFoot = Boolean(phoneChipsHtml || linkHtml);

        return `
          <article id="item-${idx}" class="eh-card eh-branch-card">
            <div class="eh-branch-card-head">
              <h2 class="eh-branch-card-title">${esc(parsed.title)}</h2>
              ${parsed.qty ? `<span class="eh-branch-card-qty eh-badge-accent">${esc(parsed.qty)}</span>` : ''}
            </div>
            ${item.meta ? `<p class="eh-branch-card-meta">${formatTechnicalMeta(item.meta)}</p>` : ''}
            ${hasFoot ? `<div class="eh-branch-card-foot">${phoneChipsHtml}${linkHtml}</div>` : ''}
          </article>
        `;
      })
      .join('');
  }
}

export function navigateBack() {
  const current = getCurrentPath();
  if (current === 'home') return;
  const entry = PATH_MAP[current];
  const target = entry && entry.parentPath ? entry.parentPath : 'home';
  navigateTo(target, false);
}

export function navigateTo(rawPath, closeDrawerAfter = false, skipHash = false, navTarget = null) {
  const path = PATH_MAP[rawPath] ? rawPath : 'home';
  const prevViewEl = currentVisibleViewEl;
  pendingNavTarget = navTarget || null;
  setCurrentPath(path);

  document.documentElement.classList.toggle('eh-home-route', path === 'home');
  document.documentElement.classList.remove('rx-cockpit-mode');

  // Auto-expand ancestors in sidebar tree
  const parts = path.split('/');
  let acc = '';
  for (let i = 0; i < parts.length - 1; i++) {
    acc = acc ? `${acc}/${parts[i]}` : parts[i];
    expandedBranches.add(acc);
  }

  const allViews = VIEW_IDS.map((id) => document.getElementById(id));
  let targetViewEl = null;

  if (path === 'home') {
    targetViewEl = document.getElementById('view-home');
    if (typeof window.__loadHomeIsland === 'function') window.__loadHomeIsland();
  } else if (REACTOR_TABS.includes(path)) {
    targetViewEl = document.getElementById(`view-${path}`);
    if (path === 'inspections') {
      const dateEl = document.getElementById('insp-date');
      if (dateEl) dateEl.value = formatDateOnly().split('/').reverse().join('-');
    }
    window.__reactorActiveTab = path;
  } else if (path === 'settings') {
    targetViewEl = document.getElementById('view-settings');
    const settingsTitle = document.getElementById('settings-title');
    if (settingsTitle && PATH_MAP[path]) settingsTitle.textContent = PATH_MAP[path].node.label;
  } else {
    targetViewEl = document.getElementById('view-branch');
  }

  const applyViewSwap = () => {
    prepareBranchView(path);
    renderBreadcrumbs(path);

    allViews.forEach((v) => {
      if (!v) return;
      v.classList.add('hidden');
      v.classList.remove('flex');
    });

    if (targetViewEl) {
      targetViewEl.classList.remove('hidden');
      targetViewEl.classList.add('flex');
    }

    currentVisibleViewEl = targetViewEl;
    const resolvedTarget = pendingNavTarget;
    pendingNavTarget = null;
    if (window.scrollY > 0 && !resolvedTarget) {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
    window.dispatchEvent(new CustomEvent('eh-route-change', { detail: { path, navTarget: resolvedTarget } }));
    if (typeof routeCallbacks.onRouteAfterSwap === 'function') {
      routeCallbacks.onRouteAfterSwap(path, resolvedTarget);
    }
  };

  renderDrawerTree();
  renderDesktopQuickNav();

  if (!skipHash && window.location.hash !== `#${path}`) {
    history.pushState(null, '', `#${path}`);
  }
  if (closeDrawerAfter && isDrawerOpen()) toggleDrawer(false);
  closeBellDropdown();

  if (typeof window.EH_TRANSITION_VIEW === 'function') {
    window.EH_TRANSITION_VIEW(prevViewEl, targetViewEl, applyViewSwap);
  } else {
    applyViewSwap();
    if (targetViewEl && typeof window.EH_ANIMATE_VIEW === 'function') {
      window.EH_ANIMATE_VIEW(targetViewEl);
    }
  }
}

export function selectReactorTab(tabId) {
  navigateTo(tabId, false, false);
}

export function initRouter(opts = {}) {
  routeCallbacks = { ...routeCallbacks, ...opts };

  // Global cross-island navigation hooks
  window.__reactorActiveTab = 'schedule';
  window.selectReactorTab = selectReactorTab;
  window.navigateTo = navigateTo;

  if (!initialized) {
    initialized = true;

    document.getElementById('internal-back-btn')?.addEventListener('click', navigateBack);

    const viewBranch = document.getElementById('view-branch');
    if (viewBranch) {
      viewBranch.addEventListener('click', (e) => {
        const backBtn = e.target.closest('[data-nav-back]');
        if (backBtn) {
          e.preventDefault();
          navigateBack();
          return;
        }
        const navEl = e.target.closest('[data-nav-path]');
        if (navEl) {
          e.preventDefault();
          const target = navEl.getAttribute('data-nav-path');
          if (target) navigateTo(target, false);
        }
      });
    }

    window.addEventListener('hashchange', () => {
      const path = window.location.hash.replace('#', '') || 'home';
      navigateTo(path, false, true);
    });
  }

  const initialPath = window.location.hash.replace('#', '') || 'home';
  navigateTo(initialPath, false, true);
}
