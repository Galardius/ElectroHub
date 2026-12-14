/**
 * ElectroHub 3.0 — Documents Library View (Search + Category Filter + Collapsible Table)
 */

import { esc, highlightAndScrollTarget } from '../../shared/utils/formatters.js';
import { getContent } from '../../core/contentStore.js';

let activeDocsCat = 'all';
let showAllDocs = false;
let initialized = false;

export function toggleDocumentsAll() {
  showAllDocs = !showAllDocs;
  renderDocumentsTable();
}

export function renderDocumentsTable() {
  const content = getContent();
  const dv = content.documentsView || {};
  const list = (content.itemsByPath && content.itemsByPath.documents) || [];
  const searchEl = document.getElementById('documents-search-input');
  const q = ((searchEl && searchEl.value) || '').trim().toLowerCase();
  const tbody = document.getElementById('documents-tbody');
  const countEl = document.getElementById('documents-count');
  const footerCount = document.getElementById('documents-footer-count');
  const toggleBtn = document.getElementById('documents-toggle-btn');
  if (!tbody) return;

  const filtered = list.filter((d) => {
    const catOk = activeDocsCat === 'all' || d.category === activeDocsCat;
    if (!catOk) return false;
    if (!q) return true;
    const hay = `${d.title || ''} ${d.categoryLabel || ''} ${d.fileType || ''} ${d.updated || ''}`.toLowerCase();
    return hay.includes(q);
  });

  const vis = showAllDocs || q ? filtered : filtered.slice(0, 15);
  if (countEl) countEl.textContent = `${filtered.length} מתוך ${list.length} מסמכים`;
  if (footerCount) footerCount.textContent = `מציג ${vis.length} מתוך ${filtered.length} מסמכים`;

  let resetBtn = document.getElementById('documents-reset-filter');
  if (!resetBtn && countEl && countEl.parentElement) {
    resetBtn = document.createElement('button');
    resetBtn.id = 'documents-reset-filter';
    resetBtn.type = 'button';
    resetBtn.className = 'eh-filter-reset-btn hidden';
    resetBtn.textContent = 'הצג רשימה מלאה';
    resetBtn.addEventListener('click', resetDocumentsSearchFilter);
    countEl.parentElement.appendChild(resetBtn);
  }
  if (resetBtn) {
    resetBtn.classList.toggle('hidden', !q && activeDocsCat === 'all');
  }
  if (toggleBtn) {
    toggleBtn.textContent = showAllDocs
      ? dv.collapseLabel || 'צמצם ל־15'
      : `${dv.showAllLabel || 'הצג הכל'} (${filtered.length})`;
    toggleBtn.classList.toggle('hidden', filtered.length <= 15 || Boolean(q));
  }

  if (!vis.length) {
    tbody.innerHTML = `<tr><td colspan="6" class="py-6 px-3 text-center text-light-on-surface-variant dark:text-dark-on-surface-variant">${esc(content.search?.noResults || 'לא נמצאו תוצאות')}</td></tr>`;
    return;
  }

  tbody.innerHTML = vis
    .map((d) => {
      const isPdf = String(d.fileType || '').toLowerCase() === 'pdf';
      const sizeTxt =
        d.sizeKb >= 1024 ? `${(d.sizeKb / 1024).toFixed(1)} MB` : `${Number(d.sizeKb || 0).toFixed(1)} KB`;
      const rawTitle = String(d.title || '');
      const extMatch = rawTitle.match(/^(.+?)(\.[A-Za-z0-9]{2,5})$/);
      const isLatinFilename = /^[A-Za-z0-9]/.test(rawTitle) && !/[\u0590-\u05FF]/.test(rawTitle);
      const titleHtml = extMatch
        ? isLatinFilename
          ? `<span dir="ltr" class="inline-block" style="unicode-bidi: isolate">${esc(extMatch[1])}<span class="font-tech text-tech-sm opacity-75">${esc(extMatch[2])}</span></span>`
          : `<span style="unicode-bidi: isolate">${esc(extMatch[1])}</span> <span dir="ltr" class="inline-block px-1.5 py-0.5 rounded eh-badge-neutral font-tech text-[11px] uppercase" style="unicode-bidi: isolate">${esc(extMatch[2].slice(1))}</span>`
        : isLatinFilename
          ? `<span dir="ltr" class="inline-block" style="unicode-bidi: isolate">${esc(rawTitle)}</span>`
          : `<span style="unicode-bidi: isolate">${esc(rawTitle)}</span>`;
      return `
        <tr data-doc-id="${esc(d.id ?? '')}" class="eh-search-target hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors">
          <td dir="ltr" class="py-2.5 px-3 font-tech text-tech-sm tabular-nums text-right text-light-on-surface-variant dark:text-dark-on-surface-variant">${esc(d.id)}</td>
          <td dir="rtl" class="py-2.5 px-3 font-title text-title-sm text-light-on-surface dark:text-dark-on-surface text-right">${d.href ? `<a href="${esc(d.href)}" target="_blank" rel="noopener" class="underline decoration-dotted underline-offset-4 hover:text-racing">${titleHtml}</a>` : titleHtml}</td>
          <td class="py-2.5 px-3 whitespace-nowrap"><span class="px-2 py-0.5 rounded-sm eh-badge-neutral font-label text-tech-sm">${esc(d.categoryLabel || '')}</span></td>
          <td class="py-2.5 px-3 whitespace-nowrap"><span dir="ltr" class="px-2 py-0.5 rounded-sm font-tech text-tech-sm uppercase ${isPdf ? 'eh-badge-accent' : 'eh-badge-neutral'}">${esc(d.fileType || '')}</span></td>
          <td dir="ltr" class="py-2.5 px-3 font-tech text-tech-sm tabular-nums text-right whitespace-nowrap">${esc(sizeTxt)}</td>
          <td dir="ltr" class="py-2.5 px-3 font-tech text-tech-sm tabular-nums text-right text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">${esc(d.updated || '—')}</td>
        </tr>
      `;
    })
    .join('');
}

export function setDocumentsCat(catId) {
  activeDocsCat = catId;
  showAllDocs = false;
  document.querySelectorAll('#documents-cat-tabs [data-dcat]').forEach((btn) => {
    const active = btn.getAttribute('data-dcat') === catId;
    btn.setAttribute('aria-selected', String(active));
    btn.className = active
      ? 'px-2 sm:px-3.5 py-1.5 rounded-[9px] eh-pill-active font-label text-[12px] sm:text-label-md whitespace-nowrap transition-colors'
      : 'px-2 sm:px-3.5 py-1.5 rounded-[9px] eh-pill-idle font-label text-[12px] sm:text-label-md whitespace-nowrap transition-colors';
  });
  renderDocumentsTable();
}

export function resetDocumentsSearchFilter() {
  const searchEl = document.getElementById('documents-search-input');
  if (searchEl) searchEl.value = '';
  setDocumentsCat('all');
}

export function focusDocumentTarget(navTarget) {
  if (!navTarget) return;
  const searchEl = document.getElementById('documents-search-input');
  if (searchEl) {
    searchEl.value = navTarget.title || '';
  }
  setDocumentsCat('all');

  const tbody = document.getElementById('documents-tbody');
  if (!tbody) return;
  const targetId =
    navTarget.docId !== null && navTarget.docId !== undefined
      ? String(navTarget.docId)
      : '';
  const el =
    (targetId && tbody.querySelector(`[data-doc-id="${CSS.escape(targetId)}"]`)) ||
    tbody.querySelector('[data-doc-id]');
  if (el) highlightAndScrollTarget(el);
}

export function initDocumentsView() {
  const content = getContent();
  const dv = content.documentsView;
  if (!dv) return;

  const titleEl = document.getElementById('documents-title');
  const subEl = document.getElementById('documents-subtitle');
  if (titleEl) titleEl.textContent = dv.title || '';
  if (subEl) subEl.textContent = dv.subtitle || '';

  const searchEl = document.getElementById('documents-search-input');
  if (searchEl) {
    searchEl.placeholder = dv.searchPlaceholder || content.search?.placeholder || 'חפש...';
  }

  const tabs = document.getElementById('documents-cat-tabs');
  if (tabs) {
    tabs.innerHTML = (dv.categories || [])
      .map(
        (c) =>
          `<button type="button" role="tab" data-dcat="${esc(c.id)}" aria-selected="${c.id === activeDocsCat}">${esc(c.label)}</button>`
      )
      .join('');
  }

  if (!initialized) {
    initialized = true;
    searchEl?.addEventListener('input', renderDocumentsTable);
    tabs?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-dcat]');
      if (btn) setDocumentsCat(btn.getAttribute('data-dcat'));
    });
    document.getElementById('documents-toggle-btn')?.addEventListener('click', toggleDocumentsAll);
  }

  setDocumentsCat('all');
}
