/**
 * ElectroHub 3.0 — Shared Formatting & Escaping Utilities
 * Single source of truth for HTML escaping, Hebrew text normalization,
 * date formatting, phone chips, and technical LTR bidi isolation.
 */

export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Normalize Hebrew quotes, geresh, gershayim, and niqqud so search queries match consistently.
 */
export function normalizeText(str) {
  return String(str ?? '')
    .toLowerCase()
    .replace(/[\u0591-\u05C7"׳״'`]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatDateOnly(d = new Date()) {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function splitBranchTitle(rawTitle) {
  const text = String(rawTitle || '').trim();
  const match = text.match(/^(.+?)\s*\((\d+\s*יח[׳']?)\)\s*$/);
  if (!match) return { title: text, qty: '' };
  return { title: match[1].trim(), qty: match[2].trim() };
}

export function formatTechnicalMeta(rawMeta) {
  const escaped = esc(rawMeta || '');
  if (!escaped) return '';
  return escaped
    .split(/(&[a-zA-Z0-9#]+;)/g)
    .map((seg) => {
      if (!seg || (seg.startsWith('&') && seg.endsWith(';'))) return seg;
      return seg.replace(
        /(?:#\d+|\b\d+\s?[–\-]\s?\d+\b|[A-Za-z][A-Za-z0-9\-/]*(?:\s+(?:[A-Za-z0-9\-/]+|→|-&gt;))*\s*(?:→|-&gt;)?|[A-Za-z][A-Za-z0-9\-/]{2,})/g,
        (token) => {
          const trimmed = token.trim();
          if (!trimmed) return token;
          const trailingSpace = token.endsWith(' ') ? ' ' : '';
          return `<span dir="ltr" class="inline-block font-tech" style="unicode-bidi: isolate">${trimmed}</span>${trailingSpace}`;
        }
      );
    })
    .join('');
}

export const PHONE_CHIP_SVG =
  '<svg class="eh-phone-chip-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>';

export function renderPhoneChips(rawPhone, label = '') {
  if (!rawPhone || !String(rawPhone).trim()) return '';
  const chips = String(rawPhone)
    .split(/[\/,]/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => {
      const tel = p.replace(/[^0-9+*#]/g, '');
      if (!tel) return '';
      const ariaTarget = label ? `${label} — ${p}` : p;
      return `<a href="tel:${esc(tel)}" class="eh-phone-chip" aria-label="חיוג אל ${esc(ariaTarget)}">${PHONE_CHIP_SVG}<bdi dir="ltr">${esc(p)}</bdi></a>`;
    })
    .filter(Boolean);
  if (!chips.length) return '';
  return `<div class="eh-phone-chips">${chips.join('')}</div>`;
}

let activeHighlightTimer = null;

export function clearHighlightTargets() {
  if (typeof document === 'undefined') return;
  document.querySelectorAll('.eh-search-highlight').forEach((el) => {
    el.classList.remove('eh-search-highlight');
  });
}

export function highlightAndScrollTarget(el) {
  if (!el || typeof window === 'undefined') return;
  clearHighlightTargets();
  el.classList.add('eh-search-target', 'eh-search-highlight');

  const reduced =
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    document.documentElement.classList.contains('eh-reduced-motion');

  window.requestAnimationFrame(() => {
    el.scrollIntoView({
      behavior: reduced ? 'instant' : 'smooth',
      block: 'center',
    });
  });

  if (activeHighlightTimer) window.clearTimeout(activeHighlightTimer);
  activeHighlightTimer = window.setTimeout(() => {
    el.classList.remove('eh-search-highlight');
  }, 2800);
}
