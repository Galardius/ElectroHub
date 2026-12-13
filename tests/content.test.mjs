import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');

function loadContent() {
  const contentPath = path.join(ROOT_DIR, 'content.js');
  const source = fs.readFileSync(contentPath, 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(source, sandbox, { filename: 'content.js' });
  return sandbox.window.ELECTROHUB_CONTENT;
}

function collectNavPaths(nodes, prefix = '', depth = 0, out = new Set()) {
  const seenIds = new Set();
  for (const node of nodes) {
    assert.equal(typeof node.id, 'string', `navTree node missing string id at "${prefix}"`);
    assert.ok(node.id.trim().length > 0, `navTree node has empty id at "${prefix}"`);
    assert.equal(typeof node.label, 'string', `navTree node "${node.id}" missing string label`);
    assert.ok(node.label.trim().length > 0, `navTree node "${node.id}" has empty label`);
    assert.ok(!seenIds.has(node.id), `Duplicate sibling navTree id "${node.id}" under "${prefix || 'root'}"`);
    seenIds.add(node.id);

    const fullPath = prefix ? `${prefix}/${node.id}` : node.id;
    const hasChildren = Array.isArray(node.children) && node.children.length > 0;

    if (node.id !== 'home' && node.id !== 'settings') {
      if (depth >= 1 || !hasChildren) {
        out.add(fullPath);
      }
      if (hasChildren) {
        collectNavPaths(node.children, fullPath, depth + 1, out);
      }
    }
  }
  return out;
}

test('content.js parses cleanly and defines required top-level structure', () => {
  const content = loadContent();
  assert.ok(content && typeof content === 'object', 'window.ELECTROHUB_CONTENT must be defined');

  assert.equal(typeof content.siteTitle, 'string');
  assert.ok(content.siteTitle.trim().length > 0, 'siteTitle must be non-empty');

  assert.ok(content.header && typeof content.header === 'object', 'header must be an object');
  for (const field of ['brandPrefix', 'brandAccent', 'department', 'unit', 'hospital']) {
    assert.equal(typeof content.header[field], 'string', `header.${field} must be a string`);
    assert.ok(content.header[field].trim().length > 0, `header.${field} must be non-empty`);
  }

  assert.ok(content.search && typeof content.search === 'object', 'search must be an object');
  for (const field of ['placeholder', 'noResults']) {
    assert.equal(typeof content.search[field], 'string', `search.${field} must be a string`);
    assert.ok(content.search[field].trim().length > 0, `search.${field} must be non-empty`);
  }

  assert.ok(content.landing && typeof content.landing === 'object', 'landing must be an object');
  for (const field of ['eyebrow', 'title']) {
    assert.equal(typeof content.landing[field], 'string', `landing.${field} must be a string`);
    assert.ok(content.landing[field].trim().length > 0, `landing.${field} must be non-empty`);
  }

  assert.ok(Array.isArray(content.navTree) && content.navTree.length > 0, 'navTree must be a non-empty array');
  assert.ok(content.itemsByPath && typeof content.itemsByPath === 'object', 'itemsByPath must be an object');
});

test('navTree paths and itemsByPath stay strictly synchronized', () => {
  const content = loadContent();
  const expectedPaths = collectNavPaths(content.navTree);
  const actualKeys = new Set(Object.keys(content.itemsByPath));

  for (const navPath of expectedPaths) {
    assert.ok(actualKeys.has(navPath), `Missing itemsByPath entry for navTree path "${navPath}"`);
    const entries = content.itemsByPath[navPath];
    assert.ok(Array.isArray(entries), `itemsByPath["${navPath}"] must be an array`);

    for (let i = 0; i < entries.length; i++) {
      const item = entries[i];
      assert.ok(item && typeof item === 'object', `itemsByPath["${navPath}"][${i}] must be an object`);
      assert.equal(typeof item.title, 'string', `itemsByPath["${navPath}"][${i}].title must be a string`);
      assert.ok(item.title.trim().length > 0, `itemsByPath["${navPath}"][${i}].title must be non-empty`);
    }
  }

  for (const key of actualKeys) {
    assert.ok(expectedPaths.has(key), `Orphan itemsByPath key "${key}" does not exist in navTree`);
  }
});

test('index.html and public PWA assets exist and are valid', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  assert.ok(html.includes('lang="he"'), 'index.html must declare lang="he"');
  assert.ok(html.includes('dir="rtl"'), 'index.html must declare dir="rtl"');
  assert.ok(html.includes('content.js'), 'index.html must load content.js');
  assert.ok(html.includes('/favicon.svg'), 'index.html must link /favicon.svg');
  assert.ok(html.includes('/manifest.webmanifest'), 'index.html must link /manifest.webmanifest');

  assert.ok(!html.includes('cdn.tailwindcss.com'), 'index.html must bundle Tailwind locally instead of cdn.tailwindcss.com');

  const swPublicPath = path.join(ROOT_DIR, 'public', 'sw.js');
  assert.ok(fs.existsSync(swPublicPath), 'public/sw.js must exist');

  const faviconPath = path.join(ROOT_DIR, 'public', 'favicon.svg');
  assert.ok(fs.existsSync(faviconPath), 'public/favicon.svg must exist');
  assert.ok(fs.readFileSync(faviconPath, 'utf8').trim().length > 0, 'public/favicon.svg must not be empty');

  const logoPath = path.join(ROOT_DIR, 'public', 'electrohub-logo.svg');
  assert.ok(fs.existsSync(logoPath), 'public/electrohub-logo.svg must exist');
  assert.ok(fs.readFileSync(logoPath, 'utf8').includes('<svg'), 'public/electrohub-logo.svg must be valid SVG');

  const manifestPath = path.join(ROOT_DIR, 'public', 'manifest.webmanifest');
  assert.ok(fs.existsSync(manifestPath), 'public/manifest.webmanifest must exist');
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(typeof manifest.name, 'string');
  assert.equal(typeof manifest.short_name, 'string');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0, 'manifest must define icons');
});

test('build output includes content.js and public assets when present', () => {
  const assetsDir = path.join(ROOT_DIR, '.cloudflare', 'output', 'v1', 'workers', 'default', 'assets');
  if (!fs.existsSync(assetsDir)) {
    return;
  }
  for (const requiredFile of ['index.html', 'content.js', 'sw.js', 'favicon.svg', 'electrohub-logo.svg', 'manifest.webmanifest']) {
    assert.ok(
      fs.existsSync(path.join(assetsDir, requiredFile)),
      `Build output missing required file "${requiredFile}" in ${assetsDir}`
    );
  }
  const builtSw = fs.readFileSync(path.join(assetsDir, 'sw.js'), 'utf8');
  assert.ok(!builtSw.includes('__EH_CACHE_VERSION__'), 'built sw.js must have injected cache version');
  assert.ok(!builtSw.includes('__EH_PRECACHE_URLS__'), 'built sw.js must have injected precache URLs');
});

test('structured real hospital datasets exist and forbidden Stitch artifacts are excluded', () => {
  const content = loadContent();
  assert.ok(Array.isArray(content.focusSlides) && content.focusSlides.length === 2, 'focusSlides must have 2 slides');
  assert.ok(content.scheduleView?.quarters?.q1 && content.scheduleView?.quarters?.q4, 'scheduleView quarters Q1-Q4 must exist');
  assert.equal(Object.keys(content.scheduleView?.groupDetails || {}).length, 12, 'scheduleView.groupDetails must cover all 12 groups');
  assert.equal(content.equipmentView?.inventory?.length, 114, 'equipmentView.inventory must have 114 entries');
  assert.equal(content.equipmentView?.serialNumbers?.length, 14, 'equipmentView.serialNumbers must have 14 entries');
  assert.equal(content.equipmentView?.bedsByDepartment?.length, 24, 'equipmentView.bedsByDepartment must have 24 departments');
  assert.equal(content.itemsByPath?.faults?.length, 27, 'itemsByPath.faults must have 27 real faults');
  assert.equal(content.itemsByPath?.contacts?.length, 21, 'itemsByPath.contacts must have 21 vendors');
  assert.equal(content.itemsByPath?.documents?.length, 33, 'itemsByPath.documents must have 33 operational documents');
  assert.equal(content.inspectionPilot?.checklist?.length, 5, 'inspectionPilot.checklist must have 5 items');

  const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  const homeJsx = fs.readFileSync(path.join(ROOT_DIR, 'src', 'components', 'HomeScreen.jsx'), 'utf8');
  for (const forbidden of ['lh3.googleusercontent.com', 'Orbitron', 'Space Mono', 'SYS-UPTIME', 'data-stitch-vh']) {
    assert.ok(!html.includes(forbidden), `index.html must not contain forbidden Stitch artifact "${forbidden}"`);
    assert.ok(!homeJsx.includes(forbidden), `HomeScreen.jsx must not contain forbidden Stitch artifact "${forbidden}"`);
  }
});

test('digital inspection forms mirror the 10 forms in טפסי מעקב PDF', () => {
  const content = loadContent();
  const forms = content.inspectionForms;
  assert.equal(forms.length, 10, 'inspectionForms must contain the 10 follow-up forms');
  const ids = new Set(forms.map((f) => f.id));
  assert.equal(ids.size, forms.length, 'inspectionForms ids must be unique');
  for (const f of forms) {
    assert.ok(f.title && f.frequency, `form ${f.id} needs title and frequency`);
    assert.ok(f.checks.length > 0 || (f.dateFields || []).length > 0, `form ${f.id} needs checks or date fields`);
    assert.ok(Array.isArray(f.units), `form ${f.id} needs units array`);
  }
  const doc = content.itemsByPath.documents.find((d) => d.href === '/documents/follow-up-forms.pdf');
  assert.ok(doc, 'documents must link the bundled follow-up forms PDF');
  assert.ok(fs.existsSync(path.join(ROOT_DIR, 'public', 'documents', 'follow-up-forms.pdf')));
});

test('scheduleModel normalizes all 12 groups x 12 months and separates frequency from external service', async () => {
  const content = loadContent();
  const {
    buildNormalizedSchedule,
    filterCellByWeek,
    getJerusalemDateParts,
    getVisibleGroups,
  } = await import('../src/schedule/scheduleModel.js');

  const model = buildNormalizedSchedule(content);
  assert.ok(model, 'normalized schedule model must build from content.js');
  assert.equal(model.months.length, 12, 'must normalize all 12 months');
  assert.equal(model.groups.length, 12, 'must normalize all 12 equipment groups');

  // MIELE September: "שבוע 2 | שנתי יגב" -> annual frequency + external service independently
  const miele = model.groupsByName['MIELE'];
  assert.ok(miele, 'MIELE group must exist');
  const mieleSep = miele.cells[8];
  assert.deepEqual(mieleSep.weeks, [2]);
  assert.deepEqual(mieleSep.frequencies, ['annual']);
  assert.equal(mieleSep.hasExternal, true);

  // MIELE December: multi-event cell "שבוע 2 תלת־חודשי · שבוע 3 מסננים"
  const mieleDec = miele.cells[11];
  assert.equal(mieleDec.events.length, 2, 'MIELE December must preserve both events');
  assert.deepEqual(mieleDec.weeks, [2, 3]);
  assert.equal(filterCellByWeek(mieleDec, '2').matches, true);
  assert.equal(filterCellByWeek(mieleDec, '3').matches, true);
  assert.equal(filterCellByWeek(mieleDec, '1').matches, false);

  // Autoclaves December: "ולידציה 11/12/13 + חודשי" -> monthly frequency + external validation + week 4
  const autoclaves = model.groupsByName['אוטוקלבים'];
  const autoDec = autoclaves.cells[11];
  assert.deepEqual(autoDec.frequencies, ['monthly']);
  assert.equal(autoDec.hasExternal, true);
  assert.deepEqual(autoDec.weeks, [4]);

  // Elevators February: "בדיקת בטיחות בודק מוסמך" -> external service, no fabricated week
  const elevators = model.groupsByName['מעליות'];
  const elevFeb = elevators.cells[1];
  assert.equal(elevFeb.hasExternal, true);
  assert.deepEqual(elevFeb.weeks, []);

  // Jerusalem date resolver returns valid month (0..11) and quarter (q1..q4)
  const parts = getJerusalemDateParts(new Date('2026-12-13T10:00:00Z'));
  assert.equal(parts.year, 2026);
  assert.equal(parts.monthIndex, 11);
  assert.equal(parts.quarterKey, 'q4');

  // Scheduled-only monthly filter returns only groups with events in that month
  const decScheduled = getVisibleGroups(model, {
    monthIndices: [11],
    selectedWeek: 'all',
    scheduledOnly: true,
  });
  assert.equal(decScheduled.length, 10, 'December has 10 scheduled equipment groups');
});

