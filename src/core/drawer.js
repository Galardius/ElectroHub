/**
 * ElectroHub 3.0 — Slide-Out Navigation Drawer (RTL Branched SVG Tree + Global Search)
 */

import { esc, normalizeText } from '../shared/utils/formatters.js';
import { STANDARD_NAV_LABELS } from '../features/search/smartSearch.js';
import {
  getContent,
  PATH_MAP,
  getCurrentPath,
  expandedBranches,
} from './contentStore.js';

let drawerOpen = false;
let drawerPendingTimer = null;
let bmTraceTargetPath = '';
let initialized = false;
let callbacks = {
  onNavigate: null,
  onEquipmentSearch: null,
};

export function isDrawerOpen() {
  return drawerOpen;
}

function renderTreeNodes(nodes, parentPath = '', depth = 0) {
  const currentPath = getCurrentPath();
  return (nodes || [])
    .map((node) => {
      const path = parentPath ? `${parentPath}/${node.id}` : node.id;
      const hasChildren = Array.isArray(node.children) && node.children.length > 0;
      const isExpanded = expandedBranches.has(path);
      const isActive = currentPath === path || (hasChildren && currentPath.startsWith(`${path}/`));

      if (depth === 0) {
        const displayLabel = STANDARD_NAV_LABELS[node.id] || node.label;
        return `
          <div class="bm-section" data-bm-section="${esc(path)}">
            <div class="bm-header-row">
              <button type="button" data-bm-action="${hasChildren ? 'toggle' : 'pick'}" data-bm-path="${esc(path)}" ${hasChildren ? `aria-expanded="${String(isExpanded)}"` : ''} class="bm-trigger ${isActive ? 'is-active' : ''} ${isExpanded ? 'is-expanded' : ''}">
                <span class="bm-trunk-stub" aria-hidden="true"></span>
                <span class="flex items-center gap-2 min-w-0">
                  ${node.icon ? `<span class="material-symbols-outlined text-[18px] shrink-0 ${isActive ? 'text-racing' : ''}" aria-hidden="true">${esc(node.icon)}</span>` : ''}
                  <span class="font-title text-title-sm truncate">${esc(displayLabel)}</span>
                </span>
                ${hasChildren ? `<span class="material-symbols-outlined text-[17px] text-light-on-surface-variant dark:text-dark-on-surface-variant transition-transform duration-300 ${isExpanded ? '-rotate-90 text-racing' : ''}" aria-hidden="true">chevron_left</span>` : ''}
              </button>
            </div>
            ${
              hasChildren
                ? `
              <div class="bm-fold ${isExpanded ? 'is-open' : ''}" data-bm-fold="${esc(path)}">
                <div class="bm-fold-inner">
                  <div class="bm-children" data-bm-branch="${esc(path)}">
                    <svg class="bm-svg" aria-hidden="true">
                      <path class="bm-svg-base" d=""></path>
                      <path class="bm-svg-trace" d="" opacity="0"></path>
                    </svg>
                    ${renderTreeNodes(node.children, path, depth + 1)}
                  </div>
                </div>
              </div>
            `
                : ''
            }
          </div>
        `;
      }

      return `
        <div class="bm-node-slot" data-bm-slot="${esc(path)}">
          <div class="flex items-center gap-1">
            <button type="button" data-bm-item="${esc(path)}" data-bm-action="${hasChildren ? 'toggle' : 'pick'}" data-bm-path="${esc(path)}" ${hasChildren ? `aria-expanded="${String(isExpanded)}"` : ''} class="bm-item flex-1 min-w-0 ${isActive ? 'is-active' : ''}">
              <span class="font-body text-label-md truncate">${esc(node.label)}</span>
              ${hasChildren ? `<span class="bm-chev material-symbols-outlined text-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant transition-transform duration-300 shrink-0 ${isExpanded ? '-rotate-90 text-racing' : ''}" aria-hidden="true">chevron_left</span>` : ''}
            </button>
          </div>
          ${
            hasChildren
              ? `
            <div class="bm-fold ${isExpanded ? 'is-open' : ''}" data-bm-fold="${esc(path)}">
              <div class="bm-fold-inner">
                <div class="bm-children" data-bm-branch="${esc(path)}">
                  <svg class="bm-svg" aria-hidden="true">
                    <path class="bm-svg-base" d=""></path>
                    <path class="bm-svg-trace" d="" opacity="0"></path>
                  </svg>
                  ${renderTreeNodes(node.children, path, depth + 1)}
                </div>
              </div>
            </div>
          `
              : ''
          }
        </div>
      `;
    })
    .join('');
}

function updateBranchGeometry(branchEl, tracePath, animateDraw = false) {
  if (!branchEl) return;
  const svg = branchEl.querySelector(':scope > .bm-svg');
  if (!svg) return;
  const basePathEl = svg.querySelector('.bm-svg-base');
  const tracePathEl = svg.querySelector('.bm-svg-trace');
  const slots = Array.from(branchEl.querySelectorAll(':scope > .bm-node-slot'));
  if (!slots.length) return;

  const trunkX = 22;
  const endX = 4;
  const r = 10;
  const h = branchEl.offsetHeight || slots.length * 36;
  svg.setAttribute('viewBox', `0 0 34 ${Math.max(h, 1)}`);

  let baseD = '';
  let activeY = null;
  let lastY = 0;

  slots.forEach((slot) => {
    const btn = slot.querySelector('.bm-item');
    const rowH = btn ? btn.offsetHeight : 34;
    const y = slot.offsetTop + rowH / 2;
    lastY = y;
    const curveStart = Math.max(0, y - r);
    baseD += `M ${trunkX} ${curveStart} Q ${trunkX} ${y} ${trunkX - r} ${y} L ${endX} ${y} `;

    const slotPath = slot.getAttribute('data-bm-slot');
    if (tracePath && (tracePath === slotPath || tracePath.startsWith(`${slotPath}/`))) {
      activeY = y;
    }
  });

  const trunkEnd = Math.max(0, lastY - r);
  basePathEl.setAttribute('d', `M ${trunkX} 0 L ${trunkX} ${trunkEnd} ${baseD}`);

  if (activeY !== null) {
    const curveStart = Math.max(0, activeY - r);
    const traceD = `M ${trunkX} 0 L ${trunkX} ${curveStart} Q ${trunkX} ${activeY} ${trunkX - r} ${activeY} L ${endX} ${activeY}`;
    const prevD = tracePathEl.getAttribute('d');
    tracePathEl.setAttribute('d', traceD);
    tracePathEl.setAttribute('opacity', '1');

    if (animateDraw || prevD !== traceD) {
      const len = tracePathEl.getTotalLength();
      tracePathEl.style.transition = 'none';
      tracePathEl.style.strokeDasharray = `${len}`;
      tracePathEl.style.strokeDashoffset = `${len}`;
      tracePathEl.getBoundingClientRect();
      tracePathEl.style.transition = '';
      tracePathEl.style.strokeDashoffset = '0';
    }
  } else {
    tracePathEl.setAttribute('opacity', '0');
  }
}

export function updateAllBranchTraces(
  targetPath = bmTraceTargetPath || getCurrentPath(),
  animateDraw = false
) {
  const navList = document.getElementById('drawer-nav-list');
  if (!navList) return;
  navList.querySelectorAll('.bm-children').forEach((branchEl) => {
    updateBranchGeometry(branchEl, targetPath, animateDraw);
  });
}

export function renderDrawerTree() {
  const navList = document.getElementById('drawer-nav-list');
  if (!navList) return;
  navList.innerHTML = renderTreeNodes(getContent().navTree || []);
  requestAnimationFrame(() => updateAllBranchTraces(bmTraceTargetPath || getCurrentPath(), false));
}

function onBranchToggle(path) {
  const willOpen = !expandedBranches.has(path);
  if (willOpen) {
    if (!path.includes('/')) {
      Array.from(expandedBranches).forEach((p) => {
        if (!p.includes('/') && p !== path) expandedBranches.delete(p);
      });
    }
    expandedBranches.add(path);
  } else {
    expandedBranches.delete(path);
  }

  const navList = document.getElementById('drawer-nav-list');
  if (!navList) return;

  navList.querySelectorAll('.bm-fold').forEach((fold) => {
    const fPath = fold.getAttribute('data-bm-fold');
    fold.classList.toggle('is-open', expandedBranches.has(fPath));
  });

  navList.querySelectorAll('.bm-section').forEach((sec) => {
    const sPath = sec.getAttribute('data-bm-section');
    const open = expandedBranches.has(sPath);
    const trig = sec.querySelector(':scope > .bm-header-row > .bm-trigger');
    if (trig) {
      trig.classList.toggle('is-expanded', open);
      if (trig.hasAttribute('aria-expanded') && trig.getAttribute('aria-expanded') !== '') {
        trig.setAttribute('aria-expanded', String(open));
      }
      const chev = trig.querySelector('.material-symbols-outlined:last-child');
      if (chev && chev.textContent.trim() === 'chevron_left') {
        chev.classList.toggle('-rotate-90', open);
        chev.classList.toggle('text-racing', open);
      }
    }
  });

  navList.querySelectorAll('.bm-node-slot').forEach((slot) => {
    const sPath = slot.getAttribute('data-bm-slot');
    const open = expandedBranches.has(sPath);
    const btn = slot.querySelector(':scope > div > .bm-item[aria-expanded]');
    if (btn) {
      btn.setAttribute('aria-expanded', String(open));
      const chev = btn.querySelector('.bm-chev');
      if (chev) {
        chev.classList.toggle('-rotate-90', open);
        chev.classList.toggle('text-racing', open);
      }
    }
  });

  requestAnimationFrame(() => updateAllBranchTraces(bmTraceTargetPath || getCurrentPath(), willOpen));
  setTimeout(() => updateAllBranchTraces(bmTraceTargetPath || getCurrentPath(), false), 320);
}

function dispatchNavigate(path) {
  if (typeof callbacks.onNavigate === 'function') {
    callbacks.onNavigate(path, false);
  } else if (typeof window.navigateTo === 'function') {
    window.navigateTo(path, false);
  }
}

function onDrawerPick(path) {
  if (drawerPendingTimer) {
    clearTimeout(drawerPendingTimer);
    drawerPendingTimer = null;
  }
  bmTraceTargetPath = path;
  updateAllBranchTraces(path, true);

  if (drawerOpen) {
    toggleDrawer(false);
    drawerPendingTimer = setTimeout(() => {
      drawerPendingTimer = null;
      bmTraceTargetPath = '';
      dispatchNavigate(path);
    }, 180);
  } else {
    bmTraceTargetPath = '';
    dispatchNavigate(path);
  }
}

export function toggleDrawer(forceState) {
  drawerOpen = typeof forceState === 'boolean' ? forceState : !drawerOpen;
  const drawer = document.getElementById('side-drawer');
  const backdrop = document.getElementById('drawer-backdrop');
  const workspace = document.getElementById('main-workspace-content');
  if (!drawer || !backdrop || !workspace) return;

  drawer.setAttribute('aria-hidden', String(!drawerOpen));

  if (drawerOpen) {
    drawer.classList.remove('translate-x-[115%]', 'opacity-0', 'pointer-events-none');
    drawer.classList.add('translate-x-0', 'opacity-100', 'pointer-events-auto');
    backdrop.classList.remove('opacity-0', 'pointer-events-none');
    backdrop.classList.add('opacity-100', 'pointer-events-auto');
    workspace.classList.add('blur-sm');
    requestAnimationFrame(() => updateAllBranchTraces(getCurrentPath(), true));
  } else {
    drawer.classList.add('translate-x-[115%]', 'opacity-0', 'pointer-events-none');
    drawer.classList.remove('translate-x-0', 'opacity-100', 'pointer-events-auto');
    backdrop.classList.add('opacity-0', 'pointer-events-none');
    backdrop.classList.remove('opacity-100', 'pointer-events-auto');
    workspace.classList.remove('blur-sm');
  }
}

function handleGlobalSearch(raw) {
  const content = getContent();
  const q = normalizeText(raw);
  const box = document.getElementById('global-search-results');
  if (!box) return;

  if (!q) {
    box.classList.add('hidden');
    box.classList.remove('flex');
    box.innerHTML = '';
    return;
  }

  const matches = [];
  Object.values(PATH_MAP).forEach((entry) => {
    if (normalizeText(entry.node.label).includes(q)) {
      const parentLabel = entry.trail.length > 1 ? entry.trail[entry.trail.length - 2].label : 'ראשי';
      matches.push({ path: entry.path, label: entry.node.label, sub: parentLabel, itemIdx: null, query: '' });
    }
  });

  Object.entries(content.itemsByPath || {}).forEach(([path, list]) => {
    const sectionLabel = PATH_MAP[path] ? PATH_MAP[path].node.label : path;
    (list || []).forEach((item, idx) => {
      const hay = normalizeText(
        `${item.title || ''} ${item.meta || ''} ${item.notes || ''} ${item.domain || ''} ${item.phone || ''} ${item.code || ''} ${item.fix || ''}`
      );
      if (hay.includes(q)) {
        matches.push({ path, label: item.title || '', sub: sectionLabel, itemIdx: idx, query: '' });
      }
    });
  });

  ((content.equipmentView && content.equipmentView.inventory) || []).forEach((inv) => {
    const hay = normalizeText(
      `${inv.name || ''} ${inv.domain || ''} ${inv.group || ''} ${inv.dept || ''} ${inv.vendor || ''} ${inv.notes || ''}`
    );
    if (hay.includes(q)) {
      matches.push({
        path: 'equipment',
        label: `${inv.name} (${inv.dept})`,
        sub: 'מלאי ציוד',
        itemIdx: null,
        query: q,
      });
    }
  });

  box.classList.remove('hidden');
  box.classList.add('flex');

  if (!matches.length) {
    box.innerHTML = `<div class="px-3 py-2 text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">${esc(content.search?.noResults || 'לא נמצאו תוצאות')}</div>`;
    return;
  }

  box.innerHTML = matches
    .slice(0, 8)
    .map(
      (m) => `
      <button type="button" data-search-path="${esc(m.path)}" data-search-idx="${m.itemIdx !== null ? m.itemIdx : ''}" data-search-query="${esc(m.query || '')}" class="w-full px-3 py-2 rounded text-right hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high flex items-center justify-between gap-2 transition-colors">
        <span class="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">${esc(m.label)}</span>
        <span class="text-tech-sm text-racing shrink-0">${esc(m.sub)}</span>
      </button>
    `
    )
    .join('');
}

function openSearchResult(path, itemIdx, filterQuery = '') {
  const input = document.getElementById('global-search-input');
  if (input) input.value = '';
  handleGlobalSearch('');

  const performNav = () => {
    dispatchNavigate(path);
    if (path === 'equipment' && filterQuery) {
      if (typeof callbacks.onEquipmentSearch === 'function') {
        callbacks.onEquipmentSearch(filterQuery);
      }
      return;
    }
    if (itemIdx !== null && Number.isFinite(itemIdx)) {
      const el =
        document.getElementById(`item-${itemIdx}`) ||
        document.getElementById(`fault-item-${itemIdx}`) ||
        document.getElementById(`contact-item-${itemIdx}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.classList.add('border-racing');
        setTimeout(() => el.classList.remove('border-racing'), 1600);
      }
    }
  };

  if (drawerOpen) {
    toggleDrawer(false);
    setTimeout(performNav, 180);
  } else {
    performNav();
  }
}

export function initDrawer(opts = {}) {
  callbacks = { ...callbacks, ...opts };

  if (!initialized) {
    initialized = true;

    document.getElementById('drawer-backdrop')?.addEventListener('click', () => toggleDrawer(false));
    document.getElementById('drawer-close-btn')?.addEventListener('click', () => toggleDrawer(false));

    const searchInput = document.getElementById('global-search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => handleGlobalSearch(e.target.value));
    }

    const searchBox = document.getElementById('global-search-results');
    if (searchBox) {
      searchBox.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-search-path]');
        if (!btn) return;
        const path = btn.getAttribute('data-search-path');
        const idxRaw = btn.getAttribute('data-search-idx');
        const itemIdx = idxRaw === '' || idxRaw === null ? null : Number(idxRaw);
        const query = btn.getAttribute('data-search-query') || '';
        openSearchResult(path, itemIdx, query);
      });
    }

    const navList = document.getElementById('drawer-nav-list');
    if (navList) {
      navList.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-bm-action]');
        if (!btn) return;
        const action = btn.getAttribute('data-bm-action');
        const path = btn.getAttribute('data-bm-path');
        if (!path) return;
        if (action === 'toggle') onBranchToggle(path);
        else onDrawerPick(path);
      });

      navList.addEventListener('mouseover', (e) => {
        const itemBtn = e.target.closest('[data-bm-item]');
        if (!itemBtn) return;
        const path = itemBtn.getAttribute('data-bm-item');
        if (path && path !== bmTraceTargetPath) {
          bmTraceTargetPath = path;
          updateAllBranchTraces(path, true);
        }
      });

      navList.addEventListener('mouseleave', () => {
        if (bmTraceTargetPath) {
          bmTraceTargetPath = '';
          updateAllBranchTraces(getCurrentPath(), false);
        }
      });
    }

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && drawerOpen) {
        toggleDrawer(false);
      }
    });
  }

  renderDrawerTree();
}
