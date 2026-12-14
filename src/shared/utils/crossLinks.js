/**
 * ElectroHub 3.0 — Cross-Module Deep Link Resolvers
 * Matches equipment and fault records against verified contacts and documents
 * in window.ELECTROHUB_CONTENT without inventing or modifying source data.
 */

import { normalizeText } from './formatters.js';

const GENERIC_WORDS = new Set([
  'ציוד',
  'מכונה',
  'מכונות',
  'לשטיפת',
  'כלים',
  'חדר',
  'ניתוח',
  'אספקה',
  'סטרילית',
  'מחלקת',
  'מטבח',
  'כללי',
  'טיפול',
]);

export function findMatchingContact(queryText, content) {
  const raw = normalizeText(queryText);
  if (!raw || !content?.itemsByPath?.contacts) return null;
  const contacts = content.itemsByPath.contacts;

  const tokens = raw
    .split(/[\s,/·\-–()]+/)
    .filter((t) => t.length >= 2 && !GENERIC_WORDS.has(t));
  if (!tokens.length) return null;

  let best = null;
  let bestScore = 0;

  for (const c of contacts) {
    const titleNorm = normalizeText(c.title);
    const metaNorm = normalizeText(`${c.domain || ''} ${c.meta || ''}`);
    let score = 0;

    if (titleNorm && raw.includes(titleNorm)) {
      score += 10;
    }
    for (const t of tokens) {
      if (titleNorm && titleNorm.includes(t)) score += 6;
      if (metaNorm && metaNorm.includes(t)) {
        // Brand/model tokens (ASCII) carry higher specificity
        score += /^[a-z0-9\-]+$/i.test(t) ? 5 : 2;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }

  return bestScore > 0 ? best : null;
}

export function findMatchingDocument(queryText, content) {
  const raw = normalizeText(queryText);
  if (!raw || !content?.itemsByPath?.documents) return null;
  const docs = content.itemsByPath.documents;

  const tokens = raw
    .split(/[\s,/·\-–()]+/)
    .filter((t) => t.length >= 3 && !GENERIC_WORDS.has(t));
  if (!tokens.length) return null;

  let best = null;
  let bestScore = 0;

  for (const d of docs) {
    const docHay = normalizeText(`${d.title || ''} ${d.categoryLabel || ''}`);
    let score = 0;
    for (const t of tokens) {
      if (docHay.includes(t)) score++;
    }
    if (score > bestScore) {
      bestScore = score;
      best = d;
    }
  }

  return bestScore > 0 ? best : null;
}
