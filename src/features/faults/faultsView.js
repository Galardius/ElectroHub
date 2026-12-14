/**
 * ElectroHub 3.0 — Faults Book View (Search + Department Filter + Live Count)
 */

import { esc, formatTechnicalMeta, highlightAndScrollTarget } from '../../shared/utils/formatters.js';
import { findMatchingContact, findMatchingDocument } from '../../shared/utils/crossLinks.js';
import { getContent } from '../../core/contentStore.js';

let activeFaultDept = 'all';
let initialized = false;

function renderFaultFixHtml(rawFix, fixPrefix = '') {
  const text = String(rawFix || '').trim();
  if (!text) {
    return '<p class="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">ממתין להשלמת נוהל טיפול</p>';
  }
  const hasSteps = /(?:^|\s)1\.\s+/.test(text) && /\s2\.\s+/.test(text);
  if (!hasSteps) {
    return `<p class="font-body text-body-md text-light-on-surface dark:text-dark-on-surface"><strong class="font-semibold text-light-on-surface dark:text-dark-on-surface">${esc(fixPrefix)}</strong>${formatTechnicalMeta(text)}</p>`;
  }
  const firstStepIdx = text.search(/(?:^|\s)1\.\s+/);
  const intro = text.slice(0, firstStepIdx).trim();
  const stepsStr = text.slice(firstStepIdx).trim();
  const steps = stepsStr
    .split(/(?:^|\s)\d+\.\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  return `
    <div class="font-body text-body-md text-light-on-surface dark:text-dark-on-surface">
      <p><strong class="font-semibold text-light-on-surface dark:text-dark-on-surface">${esc(fixPrefix)}</strong>${intro ? formatTechnicalMeta(intro) : ''}</p>
      <ol class="list-decimal list-inside space-y-1.5 mt-1.5 pr-1 text-body-md text-light-on-surface dark:text-dark-on-surface">
        ${steps.map((step) => `<li>${formatTechnicalMeta(step)}</li>`).join('')}
      </ol>
    </div>
  `;
}

export function renderFaultsCards() {
  const content = getContent();
  const fv = content.faultsView || {};
  const list = (content.itemsByPath && content.itemsByPath.faults) || [];
  const searchEl = document.getElementById('fault-search-input');
  const q = ((searchEl && searchEl.value) || '').trim().toLowerCase();
  const grid = document.getElementById('faults-cards-grid');
  const countEl = document.getElementById('faults-count');
  if (!grid) return;

  const filtered = list.filter((item) => {
    const deptOk = activeFaultDept === 'all' || item.dept === activeFaultDept;
    if (!deptOk) return false;
    if (!q) return true;
    const hay = `${item.title || ''} ${item.code || ''} ${item.deptLabel || ''} ${item.meta || ''} ${item.fix || ''}`.toLowerCase();
    return hay.includes(q);
  });

  if (countEl) {
    countEl.textContent = `מציג ${filtered.length} מתוך ${list.length} תקלות`;
  }

  let resetBtn = document.getElementById('faults-reset-filter');
  if (!resetBtn && countEl && countEl.parentElement) {
    resetBtn = document.createElement('button');
    resetBtn.id = 'faults-reset-filter';
    resetBtn.type = 'button';
    resetBtn.className = 'eh-filter-reset-btn hidden';
    resetBtn.textContent = 'הצג רשימה מלאה';
    resetBtn.addEventListener('click', resetFaultSearchFilter);
    countEl.parentElement.appendChild(resetBtn);
  }
  if (resetBtn) {
    resetBtn.classList.toggle('hidden', !q && activeFaultDept === 'all');
  }

  if (!filtered.length) {
    grid.innerHTML = `<div class="col-span-full eh-empty-state text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">${esc(content.search?.noResults || 'לא נמצאו תוצאות')}</div>`;
    return;
  }

  grid.innerHTML = filtered
    .map((f, idx) => {
      const contact = findMatchingContact(`${f.title || ''} ${f.deptLabel || ''}`, content);
      const doc = findMatchingDocument(`${f.title || ''} ${f.code || ''}`, content);
      const chips = [];
      if (contact) {
        chips.push(
          `<button type="button" data-jump-contact-id="${esc(contact.id)}" class="eh-cross-link-chip">ספק: ${esc(contact.title)}</button>`
        );
      }
      if (doc) {
        chips.push(
          `<button type="button" data-jump-doc-id="${esc(doc.id)}" data-jump-doc-title="${esc(doc.title)}" class="eh-cross-link-chip">מסמך / נוהל</button>`
        );
      }
      return `
      <article id="fault-item-${idx}" data-fault-id="${esc(f.id ?? idx)}" data-fault-code="${esc(f.code || '')}" class="eh-card eh-search-target p-5 flex flex-col justify-between gap-4">
        <div class="flex flex-col gap-2">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <span class="px-2.5 py-1 rounded-[8px] eh-badge-neutral font-label text-tech-sm">${esc(f.deptLabel || '')}</span>
            ${
              f.code
                ? `<bdi dir="ltr" class="px-2.5 py-1 rounded-[8px] eh-badge-accent font-tech text-tech-sm tabular-nums">${esc(f.code)}</bdi>`
                : `<bdi dir="ltr" class="font-tech text-tech-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">#${esc(f.id ?? idx + 1)}</bdi>`
            }
          </div>
          <h2 class="font-title text-headline-md text-light-on-surface dark:text-dark-on-surface pt-1">${esc(f.title)}</h2>
          ${f.meta ? `<p class="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">${formatTechnicalMeta(f.meta)}</p>` : ''}
        </div>
        <div class="border-t border-[var(--eh-border)] pt-3">
          ${renderFaultFixHtml(f.fix, fv.fixPrefix || '')}
          ${chips.length ? `<div class="eh-cross-links-row">${chips.join('')}</div>` : ''}
        </div>
      </article>
    `;
    })
    .join('');
}

export function setFaultDept(deptId) {
  activeFaultDept = deptId;
  document.querySelectorAll('#faults-dept-tabs [data-dept]').forEach((btn) => {
    const active = btn.getAttribute('data-dept') === deptId;
    btn.setAttribute('aria-selected', String(active));
    btn.className = active
      ? 'px-2 sm:px-3.5 py-1.5 rounded-[9px] eh-pill-active font-label text-[12px] sm:text-label-md whitespace-nowrap transition-colors'
      : 'px-2 sm:px-3.5 py-1.5 rounded-[9px] eh-pill-idle font-label text-[12px] sm:text-label-md whitespace-nowrap transition-colors';
  });
  renderFaultsCards();
}

export function resetFaultSearchFilter() {
  const searchEl = document.getElementById('fault-search-input');
  if (searchEl) searchEl.value = '';
  setFaultDept('all');
}

export function focusFaultTarget(navTarget) {
  if (!navTarget) return;
  const searchEl = document.getElementById('fault-search-input');
  if (searchEl) {
    searchEl.value = navTarget.code || navTarget.title || '';
  }
  setFaultDept('all');

  const grid = document.getElementById('faults-cards-grid');
  if (!grid) return;
  const targetId = navTarget.faultId !== null && navTarget.faultId !== undefined ? String(navTarget.faultId) : '';
  const el =
    (targetId && grid.querySelector(`[data-fault-id="${CSS.escape(targetId)}"]`)) ||
    grid.querySelector('[data-fault-id]');
  if (el) highlightAndScrollTarget(el);
}

export function initFaultsView() {
  const content = getContent();
  const fv = content.faultsView;
  if (!fv) return;

  const titleEl = document.getElementById('faults-title');
  const subEl = document.getElementById('faults-subtitle');
  if (titleEl) titleEl.textContent = fv.title || '';
  if (subEl) subEl.textContent = fv.subtitle || '';

  const searchEl = document.getElementById('fault-search-input');
  if (searchEl) {
    searchEl.placeholder = fv.searchPlaceholder || content.search?.placeholder || 'חפש...';
  }

  const tabs = document.getElementById('faults-dept-tabs');
  if (tabs) {
    tabs.innerHTML = (fv.departments || [])
      .map(
        (d) =>
          `<button type="button" role="tab" data-dept="${esc(d.id)}" aria-selected="${d.id === activeFaultDept}">${esc(d.label)}</button>`
      )
      .join('');
  }

  if (!initialized) {
    initialized = true;
    searchEl?.addEventListener('input', renderFaultsCards);
    tabs?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-dept]');
      if (btn) setFaultDept(btn.getAttribute('data-dept'));
    });

    document.getElementById('faults-cards-grid')?.addEventListener('click', (e) => {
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

  setFaultDept('all');
}
