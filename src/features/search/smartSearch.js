/**
 * ElectroHub Smart Global Search Module (src/features/search/smartSearch.js)
 * Indexes all data from window.ELECTROHUB_CONTENT (navTree, contacts, equipment,
 * serialNumbers, faults, documents) with deduplicated physical equipment records,
 * accurate pre-truncation counts, Hebrew pluralization, and context-aware targets.
 */

import { normalizeText } from '../../shared/utils/formatters.js';

export const STANDARD_NAV_LABELS = {
  home: 'בית',
  schedule: 'לוח טיפולים',
  inspections: 'ביקורות ותחזוקה',
  equipment: 'ציוד ומכונות',
  faults: 'תקלות ופתרונות',
  contacts: 'אנשי קשר',
  documents: 'מסמכים',
  settings: 'הגדרות',
};

export const SEARCH_CATEGORIES = [
  { id: 'all', label: 'הכל' },
  { id: 'contacts', label: 'אנשי קשר' },
  { id: 'equipment', label: 'ציוד' },
  { id: 'faults', label: 'תקלות' },
  { id: 'documents', label: 'מסמכים' },
  { id: 'nav', label: 'ניווט' },
];

export const DEFAULT_SEARCH_LIMIT = 20;

let cachedIndex = null;
let cachedContentRef = null;

export function formatSearchCount(count) {
  const n = Number(count) || 0;
  if (n <= 0) return 'לא נמצאו תוצאות';
  if (n === 1) return 'נמצאה תוצאה אחת';
  return `נמצאו ${n} תוצאות`;
}

export function resetSearchIndexCache() {
  cachedIndex = null;
  cachedContentRef = null;
}

export function buildSearchIndex(contentOverride = null) {
  const content =
    contentOverride ||
    (typeof window !== 'undefined' ? window.ELECTROHUB_CONTENT : null);
  if (!content) return [];
  const items = [];

  // 1. Navigation tree (using standardized top-level labels while keeping raw labels searchable)
  const walkNav = (nodes, prefix = '', trail = []) => {
    for (const node of nodes || []) {
      const path = prefix ? `${prefix}/${node.id}` : node.id;
      const displayLabel =
        !prefix && STANDARD_NAV_LABELS[node.id]
          ? STANDARD_NAV_LABELS[node.id]
          : node.label;
      const nextTrail = [...trail, displayLabel];
      items.push({
        id: `nav:${path}`,
        category: 'nav',
        catLabel: 'ניווט',
        title: displayLabel,
        subtitle:
          nextTrail.length > 1 ? nextTrail.slice(0, -1).join(' / ') : 'מסך ראשי',
        searchText: normalizeText(
          `${displayLabel} ${node.label} ${nextTrail.join(' ')} ${path}`
        ),
        path,
        navTarget: { type: 'nav', path },
      });
      if (node.children) walkNav(node.children, path, nextTrail);
    }
  };
  walkNav(content.navTree);

  // 2. Contacts & Vendors
  const contacts = (content.itemsByPath && content.itemsByPath.contacts) || [];
  contacts.forEach((c, idx) => {
    const detail = [c.domain, c.meta, c.notes].filter(Boolean).join(' · ');
    const contactId = c.id ?? idx;
    items.push({
      id: `contact:${contactId}`,
      category: 'contacts',
      catLabel: 'איש קשר',
      title: c.title || '',
      subtitle: detail || 'ספק שירות',
      badge: c.phone || '',
      phone: c.phone || '',
      searchText: normalizeText(
        `${c.title} ${c.domain} ${c.meta} ${c.notes} ${c.phone} ${c.email || ''}`
      ),
      path: 'contacts',
      navTarget: {
        type: 'contacts',
        contactId,
        category: c.category || 'all',
        title: c.title || '',
      },
    });
  });

  // 3. Equipment inventory & serial numbers (unify single-unit physical duplicates)
  const ev = content.equipmentView || {};
  const inventory = ev.inventory || [];
  const serialNumbers = ev.serialNumbers || [];

  const serialByCode = new Map();
  serialNumbers.forEach((s) => {
    if (s.serial) {
      serialByCode.set(String(s.serial).trim(), s);
    }
  });

  const mergedSerials = new Set();

  inventory.forEach((r, idx) => {
    const invId = r.id ?? idx;
    const invHay = `${r.notes || ''} ${r.name || ''}`;
    let matchedSerial = null;

    if (Number(r.qty) === 1) {
      for (const [serialCode, s] of serialByCode.entries()) {
        if (!mergedSerials.has(serialCode) && invHay.includes(serialCode)) {
          matchedSerial = s;
          break;
        }
      }
    }

    if (matchedSerial) {
      const serialCode = String(matchedSerial.serial).trim();
      mergedSerials.add(serialCode);
      const locationText = matchedSerial.location || r.dept || '';
      const subtitleParts = [r.domain, locationText, r.vendor].filter(Boolean);
      items.push({
        id: `equip-serial:${serialCode}`,
        category: 'equipment',
        catLabel: 'ציוד',
        title: r.name || matchedSerial.name || '',
        subtitle: subtitleParts.join(' · '),
        badge: serialCode,
        searchText: normalizeText(
          `${r.name} ${matchedSerial.name} ${r.domain} ${r.group} ${r.dept} ${matchedSerial.location} ${matchedSerial.capacity} ${r.vendor} ${r.notes} ${serialCode}`
        ),
        path: 'equipment',
        navTarget: {
          type: 'equipment',
          tab: 'serials',
          serial: serialCode,
          inventoryId: invId,
          query: serialCode,
        },
      });
    } else {
      items.push({
        id: `equip:${invId}`,
        category: 'equipment',
        catLabel: 'ציוד',
        title: r.name || '',
        subtitle: [r.domain, r.dept, r.vendor].filter(Boolean).join(' · '),
        badge: r.qty ? `${r.qty} יח׳` : '',
        searchText: normalizeText(
          `${r.name} ${r.domain} ${r.group} ${r.dept} ${r.vendor} ${r.notes}`
        ),
        path: 'equipment',
        navTarget: {
          type: 'equipment',
          tab: 'inventory',
          inventoryId: invId,
          query: r.name || '',
        },
      });
    }
  });

  serialNumbers.forEach((s, idx) => {
    const serialCode = String(s.serial || '').trim();
    if (serialCode && mergedSerials.has(serialCode)) return;

    const parentInv = inventory.find(
      (r) => serialCode && `${r.notes || ''} ${r.name || ''}`.includes(serialCode)
    );
    const subtitleParts = [
      parentInv?.domain,
      s.location,
      parentInv?.vendor,
      s.capacity && s.capacity !== '—' ? s.capacity : '',
    ].filter(Boolean);

    items.push({
      id: `serial:${serialCode || idx}`,
      category: 'equipment',
      catLabel: 'ציוד',
      title: s.name || '',
      subtitle: subtitleParts.join(' · '),
      badge: serialCode,
      searchText: normalizeText(
        `${s.name} ${s.location} ${s.capacity} ${serialCode} ${parentInv?.domain || ''} ${parentInv?.vendor || ''}`
      ),
      path: 'equipment',
      navTarget: {
        type: 'equipment',
        tab: 'serials',
        serial: serialCode,
        query: serialCode || s.name || '',
      },
    });
  });

  // 4. Faults & solutions
  const fv = content.faultsView || {};
  const faults = (content.itemsByPath && content.itemsByPath.faults) || [];
  faults.forEach((f, idx) => {
    const faultId = f.id ?? idx;
    items.push({
      id: `fault:${faultId}`,
      category: 'faults',
      catLabel: 'תקלה',
      title: f.title || '',
      subtitle: f.fix
        ? `${fv.fixPrefix || 'פתרון: '}${f.fix}`
        : f.meta || f.deptLabel || '',
      badge: f.code || f.deptLabel || '',
      searchText: normalizeText(
        `${f.title} ${f.code} ${f.deptLabel} ${f.meta} ${f.fix}`
      ),
      path: 'faults',
      navTarget: {
        type: 'faults',
        faultId,
        code: f.code || '',
        dept: f.dept || 'all',
        title: f.title || '',
      },
    });
  });

  // 5. Documents
  const docs = (content.itemsByPath && content.itemsByPath.documents) || [];
  docs.forEach((d, idx) => {
    const docId = d.id ?? idx;
    items.push({
      id: `doc:${docId}`,
      category: 'documents',
      catLabel: 'מסמך',
      title: d.title || '',
      subtitle: [d.categoryLabel, d.updated].filter(Boolean).join(' · '),
      badge: (d.fileType || '').toUpperCase(),
      searchText: normalizeText(`${d.title} ${d.categoryLabel} ${d.fileType}`),
      path: 'documents',
      navTarget: {
        type: 'documents',
        docId,
        category: d.category || 'all',
        title: d.title || '',
      },
    });
  });

  return items;
}

export function querySearchIndex(
  rawQuery,
  activeCat = 'all',
  limit = DEFAULT_SEARCH_LIMIT,
  contentOverride = null
) {
  const rawQ = String(rawQuery || '').trim();
  const normQ = normalizeText(rawQ);
  const terms = normQ ? normQ.split(' ').filter(Boolean) : [];
  if (!terms.length) {
    return {
      matches: [],
      counts: { all: 0 },
      totalCount: 0,
      hasMore: false,
    };
  }

  const contentRef =
    contentOverride ||
    (typeof window !== 'undefined' ? window.ELECTROHUB_CONTENT : null);

  if (!cachedIndex || !cachedIndex.length || cachedContentRef !== contentRef) {
    cachedIndex = buildSearchIndex(contentRef);
    cachedContentRef = contentRef;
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
    const normBadge = normalizeText(item.badge || '');
    let score = 1;
    if (normBadge && normBadge === normQ) score += 8;
    else if (normBadge && normBadge.startsWith(normQ)) score += 6;
    if (normTitle.startsWith(normQ)) score += 5;
    else if (normTitle.includes(normQ)) score += 3;
    scored.push({ item, score });
  }

  scored.sort((a, b) => b.score - a.score);
  const totalCount =
    activeCat === 'all' ? counts.all : counts[activeCat] || 0;
  const effectiveLimit =
    typeof limit === 'number' && limit > 0 ? limit : DEFAULT_SEARCH_LIMIT;
  const matches = scored.slice(0, effectiveLimit).map((s) => s.item);

  return {
    matches,
    counts,
    totalCount,
    hasMore: scored.length > matches.length,
  };
}

/**
 * Legacy compatibility hook: focuses the unified inline search bar (#rx-search)
 * instead of opening a separate modal dialog.
 */
export function initSmartSearch() {
  if (typeof window === 'undefined') return;

  const focusInlineSearch = (initialQuery) => {
    if (window.matchMedia && window.matchMedia('(max-width: 767px)').matches) {
      window.dispatchEvent(
        new CustomEvent('eh-open-mobile-search', {
          detail: { initialQuery: typeof initialQuery === 'string' ? initialQuery : '' },
        })
      );
      return;
    }
    const input = document.getElementById('rx-search');
    if (!input) return;
    input.focus();
    if (typeof initialQuery === 'string' && initialQuery.trim()) {
      const setter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype,
        'value'
      )?.set;
      if (setter) {
        setter.call(input, initialQuery);
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
  };

  window.openSmartSearch = focusInlineSearch;
  window.closeSmartSearch = () => {
    window.dispatchEvent(new CustomEvent('eh-close-mobile-search'));
    const input = document.getElementById('rx-search');
    if (input) input.blur();
  };
}
