/**
 * ElectroHub 3.0 — Notifications Center (Bell Popover, Drafts & Open Defects)
 */

import { esc } from '../shared/utils/formatters.js';
import { readStoredRecords, saveStore } from '../shared/utils/storage.js';
import { getContent } from './contentStore.js';

let initialized = false;

export function closeBellDropdown() {
  const dd = document.getElementById('bell-dropdown');
  const btn = document.getElementById('bell-btn');
  if (dd) dd.classList.add('hidden');
  if (btn) btn.setAttribute('aria-expanded', 'false');
}

export function renderBell(defectWriteError = '') {
  const content = getContent();
  const notif = content.notifications || {};
  const messages = content.inspectionPilot || {};
  const draftResult = readStoredRecords('electrohub_drafts');
  const defectResult = readStoredRecords('electrohub_defects');
  const { records: drafts = [] } = draftResult;
  const { records: defects = [] } = defectResult;
  const readMessage = (status) =>
    status === 'invalid' ? messages.storageInvalidError : messages.storageReadError;
  const hasReadError = draftResult.status !== 'ok' || defectResult.status !== 'ok';
  const total = drafts.length + defects.length;

  const countEl = document.getElementById('bell-count');
  if (countEl) {
    countEl.textContent = hasReadError ? '!' : String(total);
    countEl.classList.toggle('hidden', total === 0 && !hasReadError);
  }

  const draftsEl = document.getElementById('bell-drafts-list');
  if (draftsEl) {
    if (draftResult.status !== 'ok') {
      draftsEl.innerHTML = `<span role="status">${esc(readMessage(draftResult.status))}</span>`;
    } else if (!drafts.length) {
      draftsEl.innerHTML = `<span>${esc(notif.noDrafts || '')}</span>`;
    } else {
      draftsEl.innerHTML = drafts
        .map(
          (d, index) => `
          <div class="flex items-center justify-between gap-2 p-2 rounded-sm bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
            <span class="text-label-md text-light-on-surface dark:text-dark-on-surface">${esc(d.title)} <span dir="ltr" class="font-tech text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">(${esc(d.date)})</span></span>
            <button type="button" data-bell-action="continue-draft" data-draft-id="${esc(d.id || '')}" data-draft-index="${index}" class="text-racing text-label-md shrink-0 hover:underline">${esc(notif.continueLabel || '')}</button>
          </div>
        `
        )
        .join('');
    }
  }

  const defectsEl = document.getElementById('bell-defects-list');
  if (defectsEl) {
    if (defectResult.status !== 'ok') {
      defectsEl.innerHTML = `<span role="status">${esc(readMessage(defectResult.status))}</span>`;
    } else if (!defects.length) {
      defectsEl.innerHTML = `<span>${esc(notif.noDefects || '')}</span>`;
    } else {
      defectsEl.innerHTML = defects
        .map(
          (def, idx) => `
          <div class="flex items-center justify-between gap-2 p-2 rounded-sm bg-light-surface-container dark:bg-dark-surface-container border border-external">
            <div class="flex flex-col min-w-0">
              <span class="text-label-md text-light-on-surface dark:text-dark-on-surface truncate">${esc(def.item)}</span>
              <span dir="ltr" class="font-tech text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-right">${esc(def.date)}</span>
            </div>
            <button type="button" data-bell-close-defect="${idx}" class="px-2 py-1 rounded-sm eh-badge-external text-tech-sm shrink-0">${esc(notif.closeDefectLabel || '')}</button>
          </div>
        `
        )
        .join('');
    }
    if (defectWriteError) {
      const error = document.createElement('p');
      error.setAttribute('role', 'status');
      error.textContent = defectWriteError;
      defectsEl.prepend(error);
    }
  }

  window.dispatchEvent(new CustomEvent('eh-notifications-updated'));
}

export function initNotifications({ onNavigate } = {}) {
  const notif = getContent().notifications || {};
  const setText = (id, txt) => {
    const el = document.getElementById(id);
    if (el) el.textContent = txt || '';
  };

  setText('bell-title', notif.title);
  setText('bell-close-btn', notif.closeLabel);
  setText('bell-drafts-heading', notif.draftsTitle);
  setText('bell-defects-heading', notif.defectsTitle);

  if (!initialized) {
    initialized = true;
    const bellBtn = document.getElementById('bell-btn');
    const bellDropdown = document.getElementById('bell-dropdown');
    const bellClose = document.getElementById('bell-close-btn');

    if (bellBtn && bellDropdown) {
      bellBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const willOpen = bellDropdown.classList.contains('hidden');
        bellDropdown.classList.toggle('hidden', !willOpen);
        bellBtn.setAttribute('aria-expanded', String(willOpen));
      });

      bellDropdown.addEventListener('click', (e) => {
        const contBtn = e.target.closest('[data-bell-action="continue-draft"]');
        if (contBtn) {
          closeBellDropdown();
          if (typeof onNavigate === 'function') {
            onNavigate('inspections');
          } else if (typeof window.navigateTo === 'function') {
            window.navigateTo('inspections');
          }
          window.dispatchEvent(new CustomEvent('eh-continue-inspection-draft', {
            detail: { id: contBtn.dataset.draftId, index: Number(contBtn.dataset.draftIndex) },
          }));
          return;
        }
        const defBtn = e.target.closest('[data-bell-close-defect]');
        if (defBtn) {
          const idx = Number(defBtn.getAttribute('data-bell-close-defect'));
          const current = readStoredRecords('electrohub_defects');
          if (current.status !== 'ok') {
            renderBell();
            return;
          }
          const updated = current.records.filter((_, i) => i !== idx);
          const saved = saveStore('electrohub_defects', updated);
          renderBell(saved ? '' : getContent().inspectionPilot?.defectCloseError);
        }
      });

      document.addEventListener('click', (e) => {
        if (
          !bellDropdown.classList.contains('hidden') &&
          !bellDropdown.contains(e.target) &&
          !bellBtn.contains(e.target)
        ) {
          closeBellDropdown();
        }
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !bellDropdown.classList.contains('hidden')) {
          closeBellDropdown();
        }
      });
    }

    if (bellClose) {
      bellClose.addEventListener('click', closeBellDropdown);
    }
  }

  renderBell();
}
