/**
 * ElectroHub 3.0 — Central Content & Route Tree Store
 * Wraps window.ELECTROHUB_CONTENT (from content.js) and builds PATH_MAP.
 */

const FALLBACK_CONTENT = {
  siteTitle: 'ElectroHub — אלקטרו-מכניקה | המרכז הרפואי האוניברסיטאי ברזילי',
  header: {
    brandPrefix: 'Electro',
    brandAccent: 'Hub',
    badge: 'BARZILAI-EM',
    department: 'אלקטרו-מכניקה',
    unit: 'המחלקה לשירותים טכניים',
    hospital: 'המרכז הרפואי האוניברסיטאי, ביה"ח ברזילי',
  },
  search: { placeholder: 'חפש...', noResults: 'לא נמצאו תוצאות' },
  notifications: {
    title: 'מרכז התראות',
    closeLabel: 'סגור',
    draftsTitle: 'ביקורות להמשך',
    noDrafts: 'אין טיוטות פתוחות',
    continueLabel: 'המשך',
    defectsTitle: 'ליקויים פתוחים',
    noDefects: 'אין ליקויים פתוחים',
    closeDefectLabel: 'סגור ליקוי',
  },
  landing: { eyebrow: '', title: '' },
  navTree: [
    { id: 'home', label: 'בית', icon: 'home' },
    { id: 'settings', label: 'הגדרות', icon: 'settings' },
  ],
  itemsByPath: {},
};

export function getContent() {
  return (typeof window !== 'undefined' && window.ELECTROHUB_CONTENT) || FALLBACK_CONTENT;
}

export const REACTOR_TABS = ['schedule', 'equipment', 'inspections', 'faults', 'contacts', 'documents'];

export const PATH_MAP = {};

function indexTree(nodes, parentPath = '', trail = []) {
  (nodes || []).forEach((node) => {
    const path = parentPath ? `${parentPath}/${node.id}` : node.id;
    const nextTrail = [...trail, { path, label: node.label }];
    PATH_MAP[path] = { node, path, parentPath: parentPath || 'home', trail: nextTrail };
    if (Array.isArray(node.children) && node.children.length) {
      indexTree(node.children, path, nextTrail);
    }
  });
}

export function initContentStore() {
  Object.keys(PATH_MAP).forEach((k) => delete PATH_MAP[k]);
  const content = getContent();
  indexTree(content.navTree || []);

  if (typeof document !== 'undefined') {
    document.title = content.siteTitle || 'ElectroHub';
    const drawerPrefix = document.getElementById('drawer-brand-prefix');
    const drawerAccent = document.getElementById('drawer-brand-accent');
    if (drawerPrefix && content.header?.brandPrefix) {
      drawerPrefix.textContent = content.header.brandPrefix;
    }
    if (drawerAccent && content.header?.brandAccent) {
      drawerAccent.textContent = content.header.brandAccent;
    }
    const searchInput = document.getElementById('global-search-input');
    if (searchInput && content.search?.placeholder) {
      searchInput.placeholder = content.search.placeholder;
    }
  }
}

let currentPath = 'home';

export function getCurrentPath() {
  return currentPath;
}

export function setCurrentPath(path) {
  currentPath = path;
}

export const expandedBranches = new Set();
