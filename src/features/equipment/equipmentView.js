/**
 * ElectroHub 3.0 — Equipment View (690 Units Summary + Tabbed Searchable Explorer)
 */

import { esc, highlightAndScrollTarget } from '../../shared/utils/formatters.js';
import { findMatchingContact, findMatchingDocument } from '../../shared/utils/crossLinks.js';
import { getContent } from '../../core/contentStore.js';

let activeEquipCat = 'all';
let activeEquipExplorerTab = 'inventory';
let showAllEquipmentRows = false;
let initialized = false;
let navigateHandler = null;

function dispatchNavigate(path) {
  if (typeof navigateHandler === 'function') {
    navigateHandler(path);
  } else if (typeof window.navigateTo === 'function') {
    window.navigateTo(path);
  }
}

export function filterEquipmentCategory(catId) {
  activeEquipCat = catId;
  document.querySelectorAll('#equipment-cat-tabs [data-cat]').forEach((btn) => {
    const active = btn.getAttribute('data-cat') === catId;
    btn.setAttribute('aria-selected', String(active));
    btn.className = active
      ? 'px-2 sm:px-3.5 py-1.5 rounded-[9px] eh-pill-active font-label text-[12px] sm:text-label-md whitespace-nowrap transition-colors'
      : 'px-2 sm:px-3.5 py-1.5 rounded-[9px] eh-pill-idle font-label text-[12px] sm:text-label-md whitespace-nowrap transition-colors';
  });

  let visibleCount = 0;
  document.querySelectorAll('#equipment-summary-grid [data-cat]').forEach((card) => {
    const show = catId === 'all' || card.getAttribute('data-cat') === catId;
    card.classList.toggle('hidden', !show);
    if (show) visibleCount++;
  });

  const sumGrid = document.getElementById('equipment-summary-grid');
  if (sumGrid) {
    sumGrid.classList.toggle('lg:grid-cols-3', visibleCount >= 3);
    sumGrid.classList.toggle('lg:grid-cols-2', visibleCount === 2);
    sumGrid.classList.toggle('md:grid-cols-2', visibleCount >= 2);
  }
}

export function setEquipmentExplorerTab(tabId) {
  activeEquipExplorerTab = tabId;
  showAllEquipmentRows = false;
  document.querySelectorAll('#equipment-explorer-tabs [data-etab]').forEach((btn) => {
    const active = btn.getAttribute('data-etab') === tabId;
    btn.setAttribute('aria-selected', String(active));
    btn.className = active
      ? 'px-2 sm:px-3.5 py-1.5 rounded-[9px] eh-pill-active font-label text-[12px] sm:text-label-md whitespace-nowrap transition-colors'
      : 'px-2 sm:px-3.5 py-1.5 rounded-[9px] eh-pill-idle font-label text-[12px] sm:text-label-md whitespace-nowrap transition-colors';
  });
  renderEquipmentExplorer();
}

export function toggleEquipmentExplorerAll() {
  showAllEquipmentRows = !showAllEquipmentRows;
  renderEquipmentExplorer();
}

export function renderEquipmentExplorer() {
  const content = getContent();
  const ev = content.equipmentView;
  if (!ev) return;

  const searchEl = document.getElementById('equipment-explorer-search');
  const q = ((searchEl && searchEl.value) || '').trim().toLowerCase();
  const thead = document.getElementById('equipment-explorer-thead');
  const tbody = document.getElementById('equipment-explorer-tbody');
  const countEl = document.getElementById('equipment-explorer-count');
  const toggleBtn = document.getElementById('equipment-explorer-toggle');
  if (!thead || !tbody || !countEl || !toggleBtn) return;

  let resetBtn = document.getElementById('equipment-explorer-reset');
  if (!resetBtn && countEl.parentElement) {
    resetBtn = document.createElement('button');
    resetBtn.id = 'equipment-explorer-reset';
    resetBtn.type = 'button';
    resetBtn.className = 'eh-filter-reset-btn hidden';
    resetBtn.textContent = 'הצג רשימה מלאה';
    resetBtn.addEventListener('click', resetEquipmentSearchFilter);
    countEl.parentElement.appendChild(resetBtn);
  }
  if (resetBtn) {
    resetBtn.classList.toggle('hidden', !q);
  }

  if (activeEquipExplorerTab === 'inventory') {
    const allRows = ev.inventory || [];
    const rows = allRows.filter((r) => {
      if (!q) return true;
      const hay = `${r.name || ''} ${r.domain || ''} ${r.group || ''} ${r.dept || ''} ${r.vendor || ''} ${r.notes || ''}`.toLowerCase();
      return hay.includes(q);
    });
    const vis = showAllEquipmentRows || q ? rows : rows.slice(0, 15);

    thead.innerHTML = `
      <tr class="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-md">
        <th class="py-2.5 px-3">ציוד ומפרט</th>
        <th class="py-2.5 px-3">תחום</th>
        <th class="py-2.5 px-3">מיקום / מחלקה</th>
        <th class="py-2.5 px-3">כמות</th>
        <th class="py-2.5 px-3">ספק / יצרן</th>
      </tr>
    `;
    countEl.textContent = `מציג ${vis.length} מתוך ${rows.length} פריטים`;
    toggleBtn.textContent = showAllEquipmentRows
      ? ev.collapseLabel || 'צמצם ל־15'
      : `${ev.showAllLabel || 'הצג הכל'} (${rows.length})`;
    toggleBtn.classList.toggle('hidden', rows.length <= 15 || Boolean(q));

    if (!vis.length) {
      tbody.innerHTML = `<tr><td colspan="5" class="py-6 px-3 text-center text-light-on-surface-variant dark:text-dark-on-surface-variant">${esc(content.search?.noResults || 'לא נמצאו תוצאות')}</td></tr>`;
      return;
    }

    tbody.innerHTML = vis
      .map((r, idx) => {
        const contact = findMatchingContact(`${r.vendor || ''} ${r.name || ''}`, content);
        const doc = findMatchingDocument(`${r.name || ''} ${r.group || ''} ${r.vendor || ''}`, content);
        const chips = [];
        if (contact) {
          chips.push(
            `<button type="button" data-jump-contact-id="${esc(contact.id)}" class="eh-cross-link-chip" title="מעבר אל ${esc(contact.title)} באנשי קשר">ספק: ${esc(contact.title)}</button>`
          );
        }
        if (doc) {
          chips.push(
            `<button type="button" data-jump-doc-id="${esc(doc.id)}" data-jump-doc-title="${esc(doc.title)}" class="eh-cross-link-chip" title="מעבר אל ${esc(doc.title)} במסמכים">מסמך</button>`
          );
        }
        return `
        <tr data-inv-id="${esc(r.id ?? idx)}" class="eh-search-target hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors">
          <td class="py-2.5 px-3">
            <div class="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">${esc(r.name)}</div>
            ${r.notes ? `<div class="text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">${esc(r.notes)}</div>` : ''}
            ${chips.length ? `<div class="eh-cross-links-row">${chips.join('')}</div>` : ''}
          </td>
          <td class="py-2.5 px-3 whitespace-nowrap"><span class="px-2 py-0.5 rounded-sm eh-badge-neutral font-label text-tech-sm">${esc(r.domain)}</span></td>
          <td class="py-2.5 px-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">${esc(r.dept)}</td>
          <td dir="ltr" class="py-2.5 px-3 font-tech tabular-nums text-right text-light-on-surface dark:text-dark-on-surface font-bold">${esc(r.qty)}</td>
          <td class="py-2.5 px-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">${esc(r.vendor || '—')}</td>
        </tr>
      `;
      })
      .join('');
  } else if (activeEquipExplorerTab === 'serials') {
    const rows = (ev.serialNumbers || []).filter((r) => {
      if (!q) return true;
      const hay = `${r.name || ''} ${r.location || ''} ${r.capacity || ''} ${r.serial || ''}`.toLowerCase();
      return hay.includes(q);
    });
    thead.innerHTML = `
      <tr class="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-md">
        <th class="py-2.5 px-3">#</th>
        <th class="py-2.5 px-3">סוג ציוד</th>
        <th class="py-2.5 px-3">מיקום</th>
        <th class="py-2.5 px-3">נפח</th>
        <th class="py-2.5 px-3">מספר סידורי</th>
      </tr>
    `;
    countEl.textContent = `מציג ${rows.length} מתוך ${(ev.serialNumbers || []).length} מספרים סידוריים`;
    toggleBtn.classList.add('hidden');

    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="5" class="py-6 px-3 text-center text-light-on-surface-variant dark:text-dark-on-surface-variant">${esc(content.search?.noResults || 'לא נמצאו תוצאות')}</td></tr>`;
      return;
    }

    tbody.innerHTML = rows
      .map(
        (row) => `
        <tr data-serial="${esc(row.serial || '')}" class="eh-search-target hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors">
          <td dir="ltr" class="py-2.5 px-3 font-tech tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">${esc(row.idx)}</td>
          <td class="py-2 px-1.5 sm:py-2.5 sm:px-3 font-title text-[12px] sm:text-title-sm text-light-on-surface dark:text-dark-on-surface">${esc(row.name)}</td>
          <td class="py-2.5 px-3 text-light-on-surface-variant dark:text-dark-on-surface-variant">${esc(row.location)}</td>
          <td class="py-2.5 px-3 text-light-on-surface dark:text-dark-on-surface">${esc(row.capacity)}</td>
          <td dir="ltr" class="py-2.5 px-3 font-tech tabular-nums text-right ${row.highlight ? 'text-racing font-bold' : 'text-light-on-surface dark:text-dark-on-surface'}">${esc(row.serial)}</td>
        </tr>
      `
      )
      .join('');
  } else {
    const rows = (ev.bedsByDepartment || []).filter((b) => {
      if (!q) return true;
      const hay = `${b.dept || ''} ${b.note || ''} ${b.total || ''}`.toLowerCase();
      return hay.includes(q);
    });
    thead.innerHTML = `
      <tr class="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-md">
        <th class="py-2.5 px-3">מחלקה</th>
        <th class="py-2.5 px-3">חשמליות</th>
        <th class="py-2.5 px-3">בדיקה</th>
        <th class="py-2.5 px-3">לולים</th>
        <th class="py-2.5 px-3">סה״כ</th>
        <th class="py-2.5 px-3">הערות</th>
      </tr>
    `;
    const totalSum = rows.reduce((s, r) => s + (Number(r.total) || 0), 0);
    countEl.textContent = `מציג ${rows.length} מחלקות · סה״כ ${totalSum} יחידות`;
    toggleBtn.classList.add('hidden');

    if (!rows.length) {
      tbody.innerHTML = `<tr><td colspan="6" class="py-6 px-3 text-center text-light-on-surface-variant dark:text-dark-on-surface-variant">${esc(content.search?.noResults || 'לא נמצאו תוצאות')}</td></tr>`;
      return;
    }

    tbody.innerHTML = rows
      .map(
        (b) => `
        <tr class="hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors">
          <td class="py-2 px-1.5 sm:py-2.5 sm:px-3 font-title text-[12px] sm:text-title-sm text-light-on-surface dark:text-dark-on-surface">${esc(b.dept)}</td>
          <td dir="ltr" class="py-2.5 px-3 font-tech tabular-nums text-right">${esc(b.elec ?? 0)}</td>
          <td dir="ltr" class="py-2.5 px-3 font-tech tabular-nums text-right text-light-on-surface-variant dark:text-dark-on-surface-variant">${esc(b.exam ?? 0)}</td>
          <td dir="ltr" class="py-2.5 px-3 font-tech tabular-nums text-right text-light-on-surface-variant dark:text-dark-on-surface-variant">${esc(b.cribs ?? 0)}</td>
          <td dir="ltr" class="py-2.5 px-3 font-tech tabular-nums text-right font-bold ${b.highlight ? 'text-racing' : 'text-light-on-surface dark:text-dark-on-surface'}">${esc(b.total)}</td>
          <td class="py-2.5 px-3 text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">${esc(b.note || '—')}</td>
        </tr>
      `
      )
      .join('');
  }
}

export function resetEquipmentSearchFilter() {
  const expSearch = document.getElementById('equipment-explorer-search');
  if (expSearch) expSearch.value = '';
  renderEquipmentExplorer();
}

export function focusEquipmentInventorySearch(query) {
  setEquipmentExplorerTab('inventory');
  const expSearch = document.getElementById('equipment-explorer-search');
  if (expSearch) {
    expSearch.value = query || '';
    renderEquipmentExplorer();
    expSearch.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

export function focusEquipmentTarget(navTarget) {
  if (!navTarget) return;
  const tab = navTarget.tab === 'serials' ? 'serials' : 'inventory';
  activeEquipExplorerTab = tab;
  showAllEquipmentRows = true;
  document.querySelectorAll('#equipment-explorer-tabs [data-etab]').forEach((btn) => {
    const active = btn.getAttribute('data-etab') === tab;
    btn.setAttribute('aria-selected', String(active));
    btn.className = active
      ? 'px-2 sm:px-3.5 py-1.5 rounded-[9px] eh-pill-active font-label text-[12px] sm:text-label-md whitespace-nowrap transition-colors'
      : 'px-2 sm:px-3.5 py-1.5 rounded-[9px] eh-pill-idle font-label text-[12px] sm:text-label-md whitespace-nowrap transition-colors';
  });

  const expSearch = document.getElementById('equipment-explorer-search');
  if (expSearch) {
    expSearch.value = navTarget.serial || navTarget.query || '';
  }
  renderEquipmentExplorer();

  const tbody = document.getElementById('equipment-explorer-tbody');
  if (!tbody) return;
  let el = null;
  if (tab === 'serials' && navTarget.serial) {
    el = tbody.querySelector(`[data-serial="${CSS.escape(String(navTarget.serial))}"]`);
  } else if (navTarget.inventoryId !== undefined && navTarget.inventoryId !== null) {
    el = tbody.querySelector(`[data-inv-id="${CSS.escape(String(navTarget.inventoryId))}"]`);
  }
  if (!el) el = tbody.querySelector('tr[data-serial], tr[data-inv-id]');
  if (el) highlightAndScrollTarget(el);
}

export function initEquipmentView({ onNavigate } = {}) {
  if (typeof onNavigate === 'function') navigateHandler = onNavigate;
  const content = getContent();
  const ev = content.equipmentView;
  if (!ev) return;

  const titleEl = document.getElementById('equipment-title');
  const subEl = document.getElementById('equipment-subtitle');
  const subHeadingEl = document.getElementById('equipment-subbranches-heading');
  if (titleEl) titleEl.textContent = ev.title || '';
  if (subEl) subEl.textContent = ev.subtitle || '';
  if (subHeadingEl) subHeadingEl.textContent = ev.subBranchesHeading || '';

  const catTabs = document.getElementById('equipment-cat-tabs');
  if (catTabs) {
    catTabs.innerHTML = (ev.categories || [])
      .map(
        (c) =>
          `<button type="button" role="tab" data-cat="${esc(c.id)}" aria-selected="${c.id === activeEquipCat}">${esc(c.label)}</button>`
      )
      .join('');
  }

  const sumGrid = document.getElementById('equipment-summary-grid');
  if (sumGrid) {
    sumGrid.innerHTML = (ev.summaryCards || [])
      .map(
        (card) => `
        <article data-cat="${esc(card.category)}" ${card.targetPath ? `role="button" tabindex="0" data-target-path="${esc(card.targetPath)}"` : ''} class="eh-card ${card.targetPath ? 'eh-card-interactive cursor-pointer' : ''} p-5 flex flex-col justify-between gap-4">
          <div class="flex flex-col gap-2.5">
            <div class="flex items-center justify-between gap-2">
              <h2 class="font-title text-headline-md text-light-on-surface dark:text-dark-on-surface">${esc(card.title)}</h2>
              <span class="px-2.5 py-1 rounded-[8px] font-label text-tech-sm tabular-nums shrink-0 ${card.countTone === 'accent' ? 'eh-badge-accent' : 'eh-badge-neutral'}">${esc(card.count)}</span>
            </div>
            <p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">${esc(card.description)}</p>
          </div>
          <div class="border-t border-[var(--eh-border)] pt-3 flex items-center justify-between gap-2 text-label-md">
            <span class="text-light-on-surface-variant dark:text-dark-on-surface-variant">${esc(card.footerLabel)}</span>
            <span ${/^[0-9+\-\/\sA-Za-z]+$/.test(String(card.footerValue || '')) ? 'dir="ltr"' : ''} class="font-tech tabular-nums ${card.footerTone === 'accent' ? 'text-racing' : 'text-light-on-surface dark:text-dark-on-surface'}">${esc(card.footerValue)}</span>
          </div>
        </article>
      `
      )
      .join('');
  }

  const explorerTabs = document.getElementById('equipment-explorer-tabs');
  if (explorerTabs) {
    explorerTabs.innerHTML = (ev.explorerTabs || [])
      .map(
        (t) =>
          `<button type="button" role="tab" data-etab="${esc(t.id)}" aria-selected="${t.id === activeEquipExplorerTab}">${esc(t.label)}</button>`
      )
      .join('');
  }

  const expSearch = document.getElementById('equipment-explorer-search');
  if (expSearch) {
    expSearch.placeholder = ev.inventorySearchPlaceholder || content.search?.placeholder || 'חפש...';
  }

  const equipNode = (content.navTree || []).find((n) => n.id === 'equipment');
  const subGrid = document.getElementById('equipment-subbranches-grid');
  if (subGrid) {
    subGrid.innerHTML = ((equipNode && equipNode.children) || [])
      .map(
        (ch) => `
        <button type="button" data-sub-path="equipment/${esc(ch.id)}" class="eh-card eh-card-interactive min-h-[52px] px-4 py-3 flex items-center justify-between gap-2 text-right">
          <span class="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">${esc(ch.label)}</span>
          <span class="material-symbols-outlined text-[18px] text-racing shrink-0" aria-hidden="true">chevron_left</span>
        </button>
      `
      )
      .join('');
  }

  if (!initialized) {
    initialized = true;

    catTabs?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-cat]');
      if (btn) filterEquipmentCategory(btn.getAttribute('data-cat'));
    });

    sumGrid?.addEventListener('click', (e) => {
      const card = e.target.closest('[data-target-path]');
      if (card) dispatchNavigate(card.getAttribute('data-target-path'));
    });
    sumGrid?.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const card = e.target.closest('[data-target-path]');
      if (card) {
        e.preventDefault();
        dispatchNavigate(card.getAttribute('data-target-path'));
      }
    });

    explorerTabs?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-etab]');
      if (btn) setEquipmentExplorerTab(btn.getAttribute('data-etab'));
    });

    expSearch?.addEventListener('input', renderEquipmentExplorer);

    document
      .getElementById('equipment-explorer-toggle')
      ?.addEventListener('click', toggleEquipmentExplorerAll);

    subGrid?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-sub-path]');
      if (btn) dispatchNavigate(btn.getAttribute('data-sub-path'));
    });

    document.getElementById('equipment-explorer-tbody')?.addEventListener('click', (e) => {
      const contactBtn = e.target.closest('[data-jump-contact-id]');
      if (contactBtn && typeof window.navigateTo === 'function') {
        const contactId = Number(contactBtn.getAttribute('data-jump-contact-id'));
        window.navigateTo('contacts', false, false, { type: 'contacts', contactId });
        return;
      }
      const docBtn = e.target.closest('[data-jump-doc-id]');
      if (docBtn && typeof window.navigateTo === 'function') {
        const docId = Number(docBtn.getAttribute('data-jump-doc-id'));
        const title = docBtn.getAttribute('data-jump-doc-title') || '';
        window.navigateTo('documents', false, false, { type: 'documents', docId, title });
      }
    });
  }

  filterEquipmentCategory('all');
  setEquipmentExplorerTab('inventory');
}
