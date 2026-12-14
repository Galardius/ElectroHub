/**
 * ElectroHub 3.0 — Contacts & Vendors Directory View Bridge
 * Populates the Contacts page header, manages the scroll-to-top utility,
 * and bridges Global Search target focus / reset events to <ContactsView />.
 */

import { getContent, getCurrentPath } from '../../core/contentStore.js';

let initialized = false;

export function handleContactsWindowScroll() {
  const topBtn = document.getElementById('contacts-scroll-top');
  if (!topBtn) return;
  const shouldShow = getCurrentPath() === 'contacts' && window.scrollY > 220;
  topBtn.classList.toggle('hidden', !shouldShow);
}

export function resetContactsFilter() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('eh-contacts-reset'));
  }
}

export function focusContactTarget(navTarget) {
  if (!navTarget || typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('eh-contacts-focus', { detail: navTarget }));
}

export function initContactsView() {
  const content = getContent();
  const cv = content.contactsView;
  if (!cv) return;

  const titleEl = document.getElementById('contacts-title');
  const subEl = document.getElementById('contacts-subtitle');
  const pillEl = document.getElementById('contacts-total-pill');
  if (titleEl) titleEl.textContent = cv.title || '';
  if (subEl) subEl.textContent = cv.subtitle || '';
  if (pillEl) {
    const total = (content.itemsByPath && content.itemsByPath.contacts) ? content.itemsByPath.contacts.length : 0;
    pillEl.textContent = total > 0 ? String(total) : '';
  }

  if (!initialized) {
    initialized = true;

    document.getElementById('contacts-scroll-top')?.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    window.addEventListener('scroll', handleContactsWindowScroll, { passive: true });
  }
}
