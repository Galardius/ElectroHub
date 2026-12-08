/**
 * Shared localStorage persistence and content helpers for ElectroHub Mobile Field App.
 * Reuses existing desktop keys (electrohub_drafts, electrohub_defects) for full sync.
 */

export const KEYS = {
  TECH_NAME: 'electrohub_tech_name',
  DRAFTS: 'electrohub_drafts',
  DEFECTS: 'electrohub_defects',
  FIELD_FAULTS: 'electrohub_field_faults',
  SCHEDULE_DONE: 'electrohub_field_schedule_done',
  INSP_DRAFT: 'electrohub_field_insp_draft',
  INSP_HISTORY: 'electrohub_field_insp_history',
  FORCE_DESKTOP: 'electrohub_force_desktop',
};

export function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export function getTechName() {
  try {
    return localStorage.getItem(KEYS.TECH_NAME) || '';
  } catch {
    return '';
  }
}

export function setTechName(name) {
  try {
    localStorage.setItem(KEYS.TECH_NAME, String(name || '').trim());
  } catch {}
}

export function formatStamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatDateShort(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()}`;
}

export function getCurrentQuarterKey(date = new Date()) {
  const month = date.getMonth(); // 0-11
  if (month < 3) return 'q1';
  if (month < 6) return 'q2';
  if (month < 9) return 'q3';
  return 'q4';
}

export function getContent() {
  return (typeof window !== 'undefined' && window.ELECTROHUB_CONTENT) || {};
}

/**
 * Finds the best matching vendor from content.js contacts for a given domain/equipment/vendor string.
 */
export function findMatchingVendor(hintText) {
  const contacts = getContent().itemsByPath?.contacts || [];
  if (!hintText || !contacts.length) return null;
  const q = String(hintText).toLowerCase();
  const terms = q.split(/[\s,·/-]+/).filter((t) => t.length >= 2);

  let best = null;
  let bestScore = 0;
  for (const c of contacts) {
    const hay = `${c.title || ''} ${c.domain || ''} ${c.meta || ''} ${c.notes || ''}`.toLowerCase();
    let score = 0;
    if (c.title && q.includes(c.title.toLowerCase())) score += 5;
    for (const t of terms) {
      if (hay.includes(t)) score += 1;
    }
    if (score > bestScore && c.phone) {
      bestScore = score;
      best = c;
    }
  }
  return bestScore > 0 ? best : null;
}

export function emitStorageSync() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('eh-field-storage-sync'));
    if (typeof window.renderBell === 'function') {
      try {
        window.renderBell();
      } catch {}
    }
  }
}
