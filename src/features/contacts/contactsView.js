/**
 * ElectroHub 3.0 — Contacts & Vendors Directory View
 */

import { esc, formatTechnicalMeta, highlightAndScrollTarget } from '../../shared/utils/formatters.js';
import { getContent, getCurrentPath } from '../../core/contentStore.js';

const CONTACTS_COPY_ICON =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
const CONTACTS_CHECK_ICON =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" class="text-emerald-500" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
const PHONE_ICON =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>';
const MAIL_ICON =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>';

let activeContactsCat = 'all';
const contactCopyTimers = {};
let initialized = false;

export function handleContactsWindowScroll() {
  const topBtn = document.getElementById('contacts-scroll-top');
  if (!topBtn) return;
  const shouldShow = getCurrentPath() === 'contacts' && window.scrollY > 220;
  topBtn.classList.toggle('hidden', !shouldShow);
}

async function copyContactPhone(idx, phone) {
  if (!phone) return;
  try {
    await navigator.clipboard.writeText(phone);
  } catch {
    const el = document.createElement('textarea');
    el.value = phone;
    document.body.appendChild(el);
    el.select();
    document.execCommand('copy');
    document.body.removeChild(el);
  }
  const btn = document.getElementById(`contact-copy-btn-${idx}`);
  if (!btn) return;
  if (contactCopyTimers[idx]) window.clearTimeout(contactCopyTimers[idx]);
  btn.innerHTML = CONTACTS_CHECK_ICON;
  contactCopyTimers[idx] = window.setTimeout(() => {
    btn.innerHTML = CONTACTS_COPY_ICON;
  }, 1300);
}

export function renderContactsCards() {
  const content = getContent();
  const cv = content.contactsView || {};
  const list = (content.itemsByPath && content.itemsByPath.contacts) || [];
  const grid = document.getElementById('contacts-cards-grid');
  if (!grid) return;

  const filtered = list.filter((c) => activeContactsCat === 'all' || c.category === activeContactsCat);

  if (!filtered.length) {
    grid.innerHTML = `<div class="eh-empty-state text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">${esc(content.search?.noResults || 'לא נמצאו תוצאות')}</div>`;
    return;
  }

  grid.innerHTML = filtered
    .map((c, idx) => {
      const rawPhone = (c.phone || '').trim();
      const phoneParts = rawPhone
        .split(/[\/,]/)
        .map((p) => p.trim())
        .filter(Boolean);
      const primaryPhone = phoneParts[0] || '';
      const telHref = primaryPhone.replace(/[^0-9+*#]/g, '');
      const hasPhone = Boolean(telHref);
      const hasEmail = Boolean((c.email || '').trim());
      const detailText = c.meta || c.domain || c.notes || '';

      const phoneLinksHtml = hasPhone
        ? phoneParts
            .map((p) => {
              const t = p.replace(/[^0-9+*#]/g, '');
              return t
                ? `<a href="tel:${esc(t)}" class="hover:text-racing hover:underline underline-offset-4 transition-colors"><bdi dir="ltr">${esc(p)}</bdi></a>`
                : `<bdi dir="ltr">${esc(p)}</bdi>`;
            })
            .join(' <span class="opacity-40 select-none">/</span> ')
        : esc(cv.noPhoneLabel || 'ממתין לאימות');

      const callAction = hasPhone
        ? `<a href="tel:${esc(telHref)}" title="חיוג אל ${esc(primaryPhone)}" aria-label="חיוג אל ${esc(c.title)}" class="eh-btn-icon">${PHONE_ICON}</a>`
        : `<span title="${esc(cv.noPhoneLabel || 'ממתין לאימות')}" class="eh-btn-icon is-disabled">${PHONE_ICON}</span>`;

      const mailAction = hasEmail
        ? `<a href="mailto:${esc(c.email)}" title="שלח מייל אל ${esc(c.email)}" aria-label="שלח מייל אל ${esc(c.title)}" class="eh-btn-icon">${MAIL_ICON}</a>`
        : '';

      const copyAction = hasPhone
        ? `<button id="contact-copy-btn-${idx}" type="button" data-copy-idx="${idx}" data-copy-phone="${esc(primaryPhone)}" title="העתק מספר" aria-label="העתק מספר טלפון של ${esc(c.title)}" class="eh-btn-icon">${CONTACTS_COPY_ICON}</button>`
        : `<span class="eh-btn-icon is-disabled">${CONTACTS_COPY_ICON}</span>`;

      return `
        <article id="contact-item-${idx}" data-contact-id="${esc(c.id ?? idx)}" class="eh-card eh-search-target px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div class="flex-1 min-w-0 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-right">
            <span class="text-title-sm font-semibold text-light-on-surface dark:text-dark-on-surface sm:whitespace-nowrap break-words">${esc(c.title)}</span>
            ${detailText ? `<span class="text-racing font-bold select-none" aria-hidden="true">|</span><span class="text-body-md font-normal text-light-on-surface-variant dark:text-dark-on-surface-variant">${formatTechnicalMeta(detailText)}</span>` : ''}
          </div>
          <div class="shrink-0 flex flex-wrap items-center justify-between sm:justify-end gap-3 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-[var(--eh-border)]">
            <div class="flex flex-wrap items-center gap-x-1.5 gap-y-1 font-tech tabular-nums font-medium text-title-sm ${hasPhone ? 'text-light-on-surface dark:text-dark-on-surface' : 'text-light-on-surface-variant dark:text-dark-on-surface-variant opacity-75'}">
              ${phoneLinksHtml}
            </div>
            <div dir="ltr" class="flex items-center gap-1.5 shrink-0">
              ${callAction}
              ${mailAction}
              ${copyAction}
            </div>
          </div>
        </article>
      `;
    })
    .join('');
}

export function setContactsCat(catId) {
  activeContactsCat = catId;
  document.querySelectorAll('#contacts-cat-tabs [data-ccat]').forEach((btn) => {
    const active = btn.getAttribute('data-ccat') === catId;
    btn.setAttribute('aria-selected', String(active));
    btn.className = active
      ? 'inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-[9px] eh-pill-active font-label text-label-md whitespace-nowrap cursor-pointer transition-colors'
      : 'inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-[9px] eh-pill-idle font-label text-label-md whitespace-nowrap cursor-pointer transition-colors';
  });
  renderContactsCards();
}

export function resetContactsFilter() {
  setContactsCat('all');
}

export function focusContactTarget(navTarget) {
  if (!navTarget) return;
  setContactsCat('all');
  const grid = document.getElementById('contacts-cards-grid');
  if (!grid) return;
  const targetId =
    navTarget.contactId !== null && navTarget.contactId !== undefined
      ? String(navTarget.contactId)
      : '';
  const el =
    (targetId && grid.querySelector(`[data-contact-id="${CSS.escape(targetId)}"]`)) ||
    grid.querySelector('[data-contact-id]');
  if (el) highlightAndScrollTarget(el);
}

export function initContactsView() {
  const content = getContent();
  const cv = content.contactsView;
  if (!cv) return;

  const list = (content.itemsByPath && content.itemsByPath.contacts) || [];
  const titleEl = document.getElementById('contacts-title');
  const subEl = document.getElementById('contacts-subtitle');
  if (titleEl) titleEl.textContent = cv.title || '';
  if (subEl) subEl.textContent = cv.subtitle || '';

  const tabs = document.getElementById('contacts-cat-tabs');
  if (tabs) {
    tabs.innerHTML = (cv.categories || [])
      .map((c) => {
        const count =
          c.id === 'all' ? list.length : list.filter((item) => item.category === c.id).length;
        return `<button type="button" role="tab" data-ccat="${esc(c.id)}" aria-selected="${c.id === activeContactsCat}"><span>${esc(c.label)}</span><bdi dir="ltr" class="font-tech tabular-nums text-tech-sm opacity-75">(${count})</bdi></button>`;
      })
      .join('');
  }

  if (!initialized) {
    initialized = true;

    tabs?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-ccat]');
      if (btn) setContactsCat(btn.getAttribute('data-ccat'));
    });

    const grid = document.getElementById('contacts-cards-grid');
    grid?.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-copy-phone]');
      if (!btn) return;
      const idx = Number(btn.getAttribute('data-copy-idx'));
      const phone = btn.getAttribute('data-copy-phone');
      copyContactPhone(idx, phone);
    });

    document.getElementById('contacts-scroll-top')?.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    window.addEventListener('scroll', handleContactsWindowScroll, { passive: true });
  }

  setContactsCat('all');
}
