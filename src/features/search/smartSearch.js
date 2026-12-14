/**
 * ElectroHub Smart Global Search Module (src/features/search/smartSearch.js)
 * Indexes all data from window.ELECTROHUB_CONTENT (navTree, contacts, equipment,
 * serialNumbers, faults, documents, schedule) and provides an accessible Ctrl+K
 * command-palette modal with multi-term ranking, category filters, and keyboard navigation.
 */

import { esc as escHtml, normalizeText } from '../../shared/utils/formatters.js';

const RECENT_KEY = 'electrohub_recent_searches';

export const SEARCH_CATEGORIES = [
  { id: 'all', label: 'הכל' },
  { id: 'contacts', label: 'ספקים' },
  { id: 'equipment', label: 'ציוד' },
  { id: 'faults', label: 'תקלות' },
  { id: 'documents', label: 'מסמכים' },
  { id: 'nav', label: 'ניווט' },
];

const CATEGORY_META = [
  { id: 'all', label: 'הכל' },
  { id: 'contacts', label: 'ספקים ואנשי קשר' },
  { id: 'equipment', label: 'ציוד ומספרים סידוריים' },
  { id: 'faults', label: 'תקלות ופתרונות' },
  { id: 'documents', label: 'מסמכים' },
  { id: 'nav', label: 'ניווט וענפים' },
];

let cachedIndex = null;

export function querySearchIndex(rawQuery, activeCat = 'all') {
  const rawQ = String(rawQuery || '').trim();
  const normQ = normalizeText(rawQ);
  const terms = normQ ? normQ.split(' ').filter(Boolean) : [];
  if (!terms.length) {
    return { matches: [], counts: { all: 0 } };
  }

  if (!cachedIndex || !cachedIndex.length) {
    cachedIndex = buildSearchIndex();
  }

  const scored = [];
  const counts = { all: 0 };
  SEARCH_CATEGORIES.slice(1).forEach((c) => {
    counts[c.id] = 0;
  });

  for (const item of cachedIndex) {
    if (!terms.every((t) => item.searchText.includes(t))) continue;
    counts.all++;
    counts[item.category] = (counts[item.category] || 0) + 1;
    if (activeCat !== 'all' && item.category !== activeCat) continue;

    const normTitle = normalizeText(item.title);
    let score = 1;
    if (normTitle.startsWith(normQ)) score += 5;
    else if (normTitle.includes(normQ)) score += 3;
    scored.push({ item, score });
  }

  scored.sort((a, b) => b.score - a.score);
  return {
    matches: scored.slice(0, 30).map((s) => s.item),
    counts,
  };
}

function buildSearchIndex() {
  const content = window.ELECTROHUB_CONTENT;
  if (!content) return [];
  const items = [];

  // 1. Navigation tree
  const walkNav = (nodes, prefix = '', trail = []) => {
    for (const node of nodes || []) {
      const path = prefix ? `${prefix}/${node.id}` : node.id;
      const nextTrail = [...trail, node.label];
      items.push({
        id: `nav:${path}`,
        category: 'nav',
        catLabel: 'ניווט',
        title: node.label,
        subtitle: nextTrail.length > 1 ? nextTrail.slice(0, -1).join(' / ') : 'מסך ראשי',
        searchText: normalizeText(`${node.label} ${nextTrail.join(' ')} ${path}`),
        path,
      });
      if (node.children) walkNav(node.children, path, nextTrail);
    }
  };
  walkNav(content.navTree);

  // 2. Contacts & Vendors
  const contacts = (content.itemsByPath && content.itemsByPath.contacts) || [];
  contacts.forEach((c, idx) => {
    const detail = [c.domain, c.meta, c.notes].filter(Boolean).join(' · ');
    items.push({
      id: `contact:${idx}`,
      category: 'contacts',
      catLabel: 'ספק',
      title: c.title || '',
      subtitle: detail || 'ספק שירות',
      badge: c.phone || '',
      phone: c.phone || '',
      searchText: normalizeText(`${c.title} ${c.domain} ${c.meta} ${c.notes} ${c.phone} ${c.email || ''}`),
      path: 'contacts',
    });
  });

  // 3. Equipment inventory & serial numbers
  const ev = content.equipmentView || {};
  (ev.inventory || []).forEach((r, idx) => {
    items.push({
      id: `equip:${idx}`,
      category: 'equipment',
      catLabel: 'ציוד',
      title: r.name || '',
      subtitle: [r.domain, r.dept, r.vendor].filter(Boolean).join(' · '),
      badge: r.qty ? `${r.qty} יח׳` : '',
      searchText: normalizeText(`${r.name} ${r.domain} ${r.group} ${r.dept} ${r.vendor} ${r.notes}`),
      path: 'equipment',
    });
  });
  (ev.serialNumbers || []).forEach((s, idx) => {
    items.push({
      id: `serial:${idx}`,
      category: 'equipment',
      catLabel: 'סידורי',
      title: `${s.name || ''} — ${s.serial || ''}`,
      subtitle: [s.location, s.capacity].filter(Boolean).join(' · '),
      badge: s.serial || '',
      searchText: normalizeText(`${s.name} ${s.location} ${s.capacity} ${s.serial}`),
      path: 'equipment',
    });
  });

  // 4. Faults & solutions
  const fv = content.faultsView || {};
  const faults = (content.itemsByPath && content.itemsByPath.faults) || [];
  faults.forEach((f, idx) => {
    items.push({
      id: `fault:${idx}`,
      category: 'faults',
      catLabel: 'תקלה',
      title: f.title || '',
      subtitle: f.fix ? `${fv.fixPrefix || 'פתרון: '}${f.fix}` : (f.meta || f.deptLabel || ''),
      badge: f.code || f.deptLabel || '',
      searchText: normalizeText(`${f.title} ${f.code} ${f.deptLabel} ${f.meta} ${f.fix}`),
      path: 'faults',
    });
  });

  // 5. Documents
  const docs = (content.itemsByPath && content.itemsByPath.documents) || [];
  docs.forEach((d, idx) => {
    items.push({
      id: `doc:${idx}`,
      category: 'documents',
      catLabel: 'מסמך',
      title: d.title || '',
      subtitle: [d.categoryLabel, d.updated].filter(Boolean).join(' · '),
      badge: (d.fileType || '').toUpperCase(),
      searchText: normalizeText(`${d.title} ${d.categoryLabel} ${d.fileType}`),
      path: 'documents',
    });
  });

  return items;
}

function loadRecent() {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(raw) ? raw.slice(0, 5) : [];
  } catch {
    return [];
  }
}

function saveRecent(term) {
  const clean = String(term || '').trim();
  if (clean.length < 2) return;
  const next = [clean, ...loadRecent().filter(x => x !== clean)].slice(0, 5);
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  } catch {}
}

export function initSmartSearch() {
  if (document.getElementById('eh-smart-search-modal')) return;

  const modalHtml = `
    <div id="eh-smart-search-modal" role="dialog" aria-modal="true" aria-labelledby="eh-smart-search-title" class="hidden fixed inset-0 z-[70] flex items-start justify-center p-3 sm:p-6 pt-[8vh] sm:pt-[10vh] bg-black/55 backdrop-blur-sm">
      <div class="eh-glass-drawer w-full max-w-2xl rounded-[18px] border border-[var(--eh-hairline-light)] dark:border-[var(--eh-hairline-dark)] overflow-hidden flex flex-col max-h-[78vh]">
        <h2 id="eh-smart-search-title" class="sr-only">חיפוש חכם במערכת ElectroHub</h2>
        <!-- Search Input Row -->
        <div class="flex items-center gap-2.5 px-4 py-3 border-b border-transparent focus-within:border-[var(--eh-accent)] transition-colors">
          <span class="material-symbols-outlined text-[20px] text-racing shrink-0" aria-hidden="true">search</span>
          <input id="eh-smart-search-input" type="search" autocomplete="off" aria-label="חיפוש חכם במערכת" placeholder="חיפוש חכם: ספק, מכונה, קוד תקלה, מספר סידורי או מסמך..." class="w-full min-w-0 bg-transparent border-0 p-0 text-title-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:ring-0 focus:outline-none">
          <kbd dir="ltr" class="hidden sm:inline-flex items-center px-2 py-0.5 rounded-[6px] border border-[var(--eh-hairline-light)] dark:border-[var(--eh-hairline-dark)] font-tech text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0">ESC</kbd>
          <button id="eh-smart-search-close" type="button" aria-label="סגור חיפוש" class="inline-flex items-center justify-center w-8 h-8 rounded-[8px] eh-btn-tactile border border-[var(--eh-hairline-light)] dark:border-[var(--eh-hairline-dark)] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface shrink-0">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
          </button>
        </div>
        <div class="eh-divider"></div>

        <!-- Category Filter Chips -->
        <div id="eh-smart-search-cats" role="tablist" aria-label="סינון תוצאות חיפוש" class="flex items-center gap-1.5 px-4 py-2.5 overflow-x-auto bg-light-surface/60 dark:bg-dark-surface/60"></div>
        <div class="eh-divider"></div>

        <!-- Results / Recent List -->
        <div id="eh-smart-search-results" dir="ltr" class="flex-1 min-h-0 overflow-y-auto p-2.5 sm:p-3">
          <div dir="rtl" id="eh-smart-search-results-inner" role="listbox" aria-label="תוצאות חיפוש" class="flex flex-col gap-1.5"></div>
        </div>

        <!-- Footer Hints -->
        <div class="eh-divider"></div>
        <div class="px-4 py-2 flex items-center justify-between gap-2 text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <span id="eh-smart-search-status" class="font-label"></span>
          <span class="hidden sm:inline-flex items-center gap-2 font-label">
            <span>ניווט: ↑↓</span>
            <span>·</span>
            <span>פתיחה: Enter</span>
          </span>
        </div>
      </div>
    </div>
  `;

  document.body.insertAdjacentHTML('beforeend', modalHtml);

  const modal = document.getElementById('eh-smart-search-modal');
  const input = document.getElementById('eh-smart-search-input');
  const closeBtn = document.getElementById('eh-smart-search-close');
  const catsEl = document.getElementById('eh-smart-search-cats');
  const innerEl = document.getElementById('eh-smart-search-results-inner');
  const statusEl = document.getElementById('eh-smart-search-status');

  let index = [];
  let activeCat = 'all';
  let currentMatches = [];
  let activeIdx = 0;

  function renderCategories(counts) {
    catsEl.innerHTML = CATEGORY_META.map(cat => {
      const count = counts[cat.id] ?? 0;
      const active = activeCat === cat.id;
      return `
        <button type="button" role="tab" aria-selected="${active}" data-scat="${cat.id}" class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 font-label text-label-md transition-colors ${
          active ? 'eh-pill-active' : 'eh-pill-idle border border-[var(--eh-hairline-light)] dark:border-[var(--eh-hairline-dark)]'
        }">
          <span>${escHtml(cat.label)}</span>
          <span dir="ltr" class="font-tech text-tech-sm tabular-nums opacity-75">(${count})</span>
        </button>
      `;
    }).join('');

    catsEl.querySelectorAll('[data-scat]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeCat = btn.getAttribute('data-scat');
        activeIdx = 0;
        updateResults();
      });
    });
  }

  function selectResult(item) {
    if (!item) return;
    const q = input.value.trim();
    if (q) saveRecent(q);
    closeSearch();
    if (typeof window.navigateTo === 'function') {
      window.navigateTo(item.path, false);
    }
  }

  function updateResults() {
    if (!index.length) index = buildSearchIndex();
    const rawQ = input.value.trim();
    const normQ = normalizeText(rawQ);
    const terms = normQ ? normQ.split(' ').filter(Boolean) : [];

    // Empty query: show recent searches + quick shortcuts
    if (!terms.length) {
      const counts = { all: index.length };
      CATEGORY_META.slice(1).forEach(c => {
        counts[c.id] = index.filter(it => it.category === c.id).length;
      });
      renderCategories(counts);

      const recent = loadRecent();
      currentMatches = [];
      statusEl.textContent = 'הקלד מילת חיפוש או בחר קיצור דרך';

      const recentHtml = recent.length
        ? `
          <div class="px-2 pt-1 pb-2">
            <div class="font-label text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1.5">חיפושים אחרונים</div>
            <div class="flex flex-wrap gap-1.5">
              ${recent.map(r => `<button type="button" data-recent="${escHtml(r)}" class="px-2.5 py-1 rounded-[8px] border border-[var(--eh-hairline-light)] dark:border-[var(--eh-hairline-dark)] eh-btn-tactile font-label text-label-md text-light-on-surface dark:text-dark-on-surface">${escHtml(r)}</button>`).join('')}
            </div>
          </div>
        `
        : '';

      const quickNav = index.filter(it => it.category === 'nav').slice(0, 6);
      currentMatches = quickNav;
      innerEl.innerHTML = recentHtml + quickNav.map((it, idx) => renderItemRow(it, idx)).join('');
      bindRowEvents();
      return;
    }

    // Multi-term AND match with relevance scoring
    const scored = [];
    const counts = { all: 0 };
    CATEGORY_META.slice(1).forEach(c => { counts[c.id] = 0; });

    for (const item of index) {
      if (!terms.every(t => item.searchText.includes(t))) continue;
      counts.all++;
      counts[item.category] = (counts[item.category] || 0) + 1;
      if (activeCat !== 'all' && item.category !== activeCat) continue;

      const normTitle = normalizeText(item.title);
      let score = 1;
      if (normTitle.startsWith(normQ)) score += 5;
      else if (normTitle.includes(normQ)) score += 3;
      scored.push({ item, score });
    }

    scored.sort((a, b) => b.score - a.score);
    currentMatches = scored.slice(0, 40).map(s => s.item);
    if (activeIdx >= currentMatches.length) activeIdx = 0;

    renderCategories(counts);
    statusEl.textContent = `נמצאו ${currentMatches.length} תוצאות`;

    if (!currentMatches.length) {
      innerEl.innerHTML = `<div class="p-6 text-center font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">לא נמצאו תוצאות עבור "${escHtml(rawQ)}"</div>`;
      return;
    }

    innerEl.innerHTML = currentMatches.map((it, idx) => renderItemRow(it, idx)).join('');
    bindRowEvents();
  }

  function renderItemRow(it, idx) {
    const isSelected = idx === activeIdx;
    const firstPhone = it.phone ? it.phone.split(/[\/,]/)[0].trim().replace(/[^0-9+*#]/g, '') : '';
    return `
      <div data-sidx="${idx}" role="option" aria-selected="${isSelected}" class="soft-card rounded-[11px] border px-3.5 py-2.5 flex items-center justify-between gap-3 cursor-pointer ${
        isSelected ? 'border-[var(--eh-accent)]' : 'border-[var(--eh-hairline-light)] dark:border-[var(--eh-hairline-dark)]'
      }">
        <div class="min-w-0 flex-1 flex flex-col gap-0.5 text-right">
          <div class="flex items-center gap-2 min-w-0">
            <span class="px-2 py-0.5 rounded-sm eh-badge-neutral font-label text-tech-sm shrink-0">${escHtml(it.catLabel)}</span>
            <span class="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">${escHtml(it.title)}</span>
          </div>
          ${it.subtitle ? `<span class="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">${escHtml(it.subtitle)}</span>` : ''}
        </div>
        <div class="shrink-0 flex items-center gap-2">
          ${it.badge ? `<span class="font-tech text-tech-sm tabular-nums text-light-on-surface dark:text-dark-on-surface">${escHtml(it.badge)}</span>` : ''}
          ${firstPhone ? `<a href="tel:${escHtml(firstPhone)}" data-sphone="true" title="חיוג" class="grid h-7 w-7 place-items-center rounded-[7px] border border-[var(--eh-hairline-light)] dark:border-[var(--eh-hairline-dark)] eh-btn-tactile text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-racing"><span class="material-symbols-outlined text-[15px]" aria-hidden="true">call</span></a>` : ''}
          <span class="material-symbols-outlined text-[16px] text-light-on-surface-variant dark:text-dark-on-surface-variant" aria-hidden="true">chevron_left</span>
        </div>
      </div>
    `;
  }

  function bindRowEvents() {
    innerEl.querySelectorAll('[data-recent]').forEach(btn => {
      btn.addEventListener('click', () => {
        input.value = btn.getAttribute('data-recent') || '';
        activeIdx = 0;
        updateResults();
        input.focus();
      });
    });
    innerEl.querySelectorAll('[data-sidx]').forEach(row => {
      row.addEventListener('click', e => {
        if (e.target.closest('[data-sphone]')) return;
        const idx = Number(row.getAttribute('data-sidx'));
        selectResult(currentMatches[idx]);
      });
    });
  }

  function openSearch(initialQuery) {
    index = buildSearchIndex();
    activeCat = 'all';
    activeIdx = 0;
    if (typeof initialQuery === 'string') input.value = initialQuery;
    modal.classList.remove('hidden');
    updateResults();
    setTimeout(() => input.focus(), 20);
  }

  function closeSearch() {
    modal.classList.add('hidden');
  }

  window.openSmartSearch = openSearch;
  window.closeSmartSearch = closeSearch;

  closeBtn.addEventListener('click', closeSearch);
  modal.addEventListener('click', e => {
    if (e.target === modal) closeSearch();
  });
  input.addEventListener('input', () => {
    activeIdx = 0;
    updateResults();
  });

  input.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      e.preventDefault();
      closeSearch();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (currentMatches.length) {
        activeIdx = (activeIdx + 1) % currentMatches.length;
        updateResults();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (currentMatches.length) {
        activeIdx = (activeIdx - 1 + currentMatches.length) % currentMatches.length;
        updateResults();
      }
    } else if (e.key === 'Enter') {
      if (currentMatches[activeIdx]) {
        e.preventDefault();
        selectResult(currentMatches[activeIdx]);
      }
    }
  });

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (modal.classList.contains('hidden')) openSearch();
      else closeSearch();
    }
  });
}
