import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { createAccessVerifier, createSessionHandler } from '../server/accessIdentity.js';
import pilotWorker, { handleStorageStatus } from '../server/pilotWorker.js';
import { applyInspectionRestore, createInspectionBackup, previewInspectionRestore } from '../src/features/inspections/inspectionBackup.js';
import { readStoredRecords, saveStore } from '../src/shared/utils/storage.js';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');

test('pilot storage status only checks the private bucket after a successful member session', async () => {
  const request = new Request('https://example.invalid/api/storage');
  const unauthorized = Response.json({ error: 'authentication_required' }, { status: 401 });
  const authorized = () => Response.json({ member: { role: 'technician' } });
  let reads = 0;
  const bucket = {
    async head(key) {
      reads++;
      assert.equal(key, 'system/pilot-storage-check.txt');
      return { size: 24 };
    },
  };
  assert.equal(await handleStorageStatus(request, async () => unauthorized, bucket), unauthorized);
  assert.equal(reads, 0);
  const status = await handleStorageStatus(request, authorized, bucket);
  assert.equal(reads, 1);
  assert.deepEqual(await status.json(), { storage: 'ready' });
  assert.equal(status.headers.get('Cache-Control'), 'no-store');
  assert.equal((await handleStorageStatus(request, authorized)).status, 503);
});

test('the pilot validates signed Access claims and obtains the role only from the member directory', async () => {
  const issuer = 'https://test-team.cloudflareaccess.com';
  const audience = 'electrohub-pilot-test';
  const now = Date.parse('2026-12-14T12:00:00Z');
  const algorithm = { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' };
  const pair = await crypto.subtle.generateKey(algorithm, true, ['sign', 'verify']);
  const jwk = { ...await crypto.subtle.exportKey('jwk', pair.publicKey), alg: 'RS256', use: 'sig', kid: 'fixture-key' };
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
  const claims = {
    iss: issuer, aud: [audience], exp: now / 1000 + 60, sub: 'fixture-id',
    email: 'Tech@EXAMPLE.INVALID', role: 'system_admin',
  };
  async function mint(value, header = { alg: 'RS256', kid: 'fixture-key' }) {
    const data = `${encode(header)}.${encode(value)}`;
    const signature = await crypto.subtle.sign(algorithm, pair.privateKey, new TextEncoder().encode(data));
    return `${data}.${Buffer.from(signature).toString('base64url')}`;
  }
  const request = (jwt, extra = {}) => new Request('https://example.invalid/api/session', {
    headers: { 'Cf-Access-Jwt-Assertion': jwt, ...extra },
  });
  const verifyAccess = createAccessVerifier({
    issuer, audience, now: () => now,
    fetchKeys: (url) => {
      assert.equal(url, `${issuer}/cdn-cgi/access/certs`);
      return Response.json({ keys: [jwk] });
    },
  });
  const token = await mint(claims);
  assert.deepEqual(await verifyAccess(request(token)), { issuer, subject: 'fixture-id', email: 'tech@example.invalid' });
  assert.equal(await verifyAccess(request(await mint({ ...claims, aud: ['other-app'] }))), null);
  assert.equal(await verifyAccess(request(await mint({ ...claims, exp: now / 1000 }))), null);
  const [head, , sig] = token.split('.');
  assert.equal(await verifyAccess(request(`${head}.${encode({ ...claims, sub: 'changed' })}.${sig}`)), null);

  const database = {
    prepare(sql) {
      assert.match(sql, /AND\s+active = 1/);
      return { bind: (...args) => ({ first: async () => {
        assert.deepEqual(args, [issuer, 'fixture-id']);
        return { id: 'staff-1', name: 'Technician', role: 'technician' };
      } }) };
    },
  };
  const handle = createSessionHandler({ verifyAccess, database });
  const response = await handle(request(token, { 'X-Role': 'system_admin' }));
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
  assert.equal((await response.json()).member.role, 'technician');
  const unauthenticated = await handle(new Request('https://example.invalid/api/session'));
  assert.equal(unauthenticated.status, 401);
  assert.equal((await pilotWorker.fetch(request(token), {})).status, 503);
});

test('a pilot invitation binds only the first verified subject, with its stored role', async (t) => {
  const sqlite = process.getBuiltinModule?.('node:sqlite');
  if (!sqlite) {
    t.skip('The local schema test uses the Node.js SQLite module');
    return;
  }
  const sqliteDb = new sqlite.DatabaseSync(':memory:');
  t.after(() => sqliteDb.close());
  for (const migration of ['0001_shared_records.sql', '0002_pilot_invites.sql']) {
    sqliteDb.exec(fs.readFileSync(path.join(ROOT_DIR, 'migrations', migration), 'utf8'));
  }
  const issuer = 'https://fixture.cloudflareaccess.com';
  const email = 'tech@example.invalid';
  sqliteDb.prepare('INSERT INTO pilot_invites (identity_issuer,email,display_name,role) VALUES (?,?,?,?)')
    .run(issuer, email, 'Fixture Technician', 'technician');
  const database = {
    prepare(sql) {
      const query = sqliteDb.prepare(sql);
      return { bind: (...args) => ({ first: () => query.get(...args), run: () => query.run(...args) }) };
    },
  };
  let identity = { issuer, email: 'outside@example.invalid', subject: 'stranger' };
  const handle = createSessionHandler({ verifyAccess: async () => identity, database });
  const request = new Request('https://example.invalid/api/session');
  assert.equal((await handle(request)).status, 403);
  identity = { issuer, email, subject: 'first', role: 'system_admin' };
  const first = await handle(request);
  assert.equal(first.status, 200);
  assert.equal((await first.json()).member.role, 'technician');
  identity.subject = 'second';
  assert.equal((await handle(request)).status, 403);
  identity.subject = 'first';
  sqliteDb.prepare('UPDATE team_members SET active = 0 WHERE identity_subject = ?').run('first');
  assert.equal((await handle(request)).status, 403);
  assert.equal(sqliteDb.prepare('SELECT count(*) AS count FROM team_members').get().count, 1);
});

test('the service worker serves hashed build assets from cache when Origin differs', async () => {
  const handlers = {};
  let cachedMatch;
  let fetchCount = 0;
  const cached = new Response('cached JavaScript');
  const source = fs.readFileSync(path.join(ROOT_DIR, 'public', 'sw.js'), 'utf8');
  vm.runInNewContext(source, {
    URL,
    Response,
    __EH_PRECACHE_URLS__: [],
    self: {
      location: { origin: 'https://example.test' },
      addEventListener(type, handler) { handlers[type] = handler; },
    },
    caches: {
      async open() {
        return {
          async match(request, options) {
            cachedMatch = { url: request.url, ignoreVary: options.ignoreVary };
            return options.ignoreVary ? cached : undefined;
          },
        };
      },
    },
    fetch: async () => { fetchCount++; throw new Error('Offline'); },
  }, { filename: 'sw.js' });

  const respond = (path) => new Promise((resolve) => {
    handlers.fetch({
      request: { method: 'GET', mode: 'cors', url: `https://example.test${path}` },
      respondWith: resolve,
    });
  });
  assert.equal(await respond('/assets/index-aBCDEf_1.js'), cached);
  assert.equal(cachedMatch.ignoreVary, true);
  assert.equal(fetchCount, 0);
  assert.equal((await respond('/assets/manual.css')).status, 503);
  assert.equal(cachedMatch.ignoreVary, false);
  let apiIntercepted = false;
  handlers.fetch({
    request: { method: 'GET', mode: 'cors', url: 'https://example.test/api/session' },
    respondWith() { apiIntercepted = true; },
  });
  assert.equal(apiIntercepted, false);
});

test('official templates identify external activities and keep the team checks and exclusions', () => {
  const content = loadContent();
  const forms = content.inspectionForms;
  const autoclave = forms.find((form) => form.id === 'autoclave-annual');
  const miele = forms.find((form) => form.id === 'miele-annual');
  const team = autoclave.columns.filter((column) => column.performedBy !== 'external');
  assert.equal(team.length, 2);
  assert.equal(team[0].excludeUnits.length, 2);
  assert.ok(team.every((column) => column.type === 'check'));
  assert.equal(autoclave.columns.filter((column) => column.performedBy === 'external').length, 1);
  assert.ok(miele.columns.every((column) => column.performedBy === 'external'));
  assert.deepEqual(Object.keys(content.externalMaintenance.kinds), [
    'chemical-cleaning', 'validation', 'certified-inspection', 'external-service',
  ]);
});

function mockInspectionStorage(t) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const values = new Map();
  const mock = { blocked: '', unavailable: false, values };
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem(key) {
        if (mock.unavailable) throw new Error('Storage unavailable');
        return values.get(key) ?? null;
      },
      setItem(key, value) {
        if (key === mock.blocked) throw new Error('Storage quota exceeded');
        values.set(key, value);
      },
    },
  });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  });
  return mock;
}

test('inspection storage distinguishes missing, invalid and unavailable data and reports failed writes', (t) => {
  const storage = mockInspectionStorage(t);
  const key = 'electrohub_drafts';
  assert.deepEqual(readStoredRecords(key), { status: 'ok', records: [] });
  for (const raw of ['{', '{}', '[null]', '[1]']) {
    storage.values.set(key, raw);
    assert.equal(readStoredRecords(key).status, 'invalid');
    assert.equal(storage.values.get(key), raw);
  }
  storage.blocked = key;
  assert.equal(saveStore(key, [{ title: 'draft', date: '' }]), false);
  assert.equal(storage.values.get(key), '[1]');
  storage.unavailable = true;
  assert.equal(readStoredRecords(key).status, 'unavailable');
});

test('inspection backup previews without writing and restores after a partial write without duplicates', (t) => {
  const storage = mockInspectionStorage(t);
  const history = 'electrohub_field_insp_history';
  const drafts = 'electrohub_drafts';
  const record = {
    id: 'inspection-1', title: 'fixture', date: '14.12.2026', units: [], columns: [],
    items: [], dateValues: [], signatureUrl: 'data:image/png;base64,iVBORw0KGgo=',
  };
  const draft = { title: 'draft', date: '14.12.2026' };
  saveStore(history, [record]);
  saveStore(drafts, [draft, draft]);
  const exported = createInspectionBackup();
  assert.equal(exported.status, 'ok');
  const file = JSON.parse(JSON.stringify(exported.backup));
  storage.values.clear();
  let plan = previewInspectionRestore(file);
  assert.equal(plan.additions.drafts.length, 2);
  assert.equal(storage.values.size, 0);
  storage.blocked = drafts;
  assert.equal(applyInspectionRestore(file, plan).status, 'importPartial');
  assert.deepEqual(readStoredRecords(history).records, [record]);
  storage.blocked = '';
  plan = previewInspectionRestore(file);
  assert.equal(plan.duplicates, 1);
  assert.equal(applyInspectionRestore(file, plan).status, 'ok');
  assert.deepEqual(readStoredRecords(drafts).records, [draft, draft]);
  assert.equal(previewInspectionRestore(file).duplicates, 3);
  const updated = structuredClone(file);
  updated.records.inspections[0].title = 'different content';
  assert.equal(previewInspectionRestore(updated).status, 'fileConflict');
  updated.records.inspections[0].signatureUrl = 'https://example.invalid/signature.png';
  assert.equal(previewInspectionRestore(updated).status, 'invalidFile');
  assert.equal(previewInspectionRestore({ ...file, version: 2 }).status, 'invalidFile');
});

test('inspection restore requires a fresh preview when the local records change', (t) => {
  mockInspectionStorage(t);
  const key = 'electrohub_drafts';
  saveStore(key, [{ title: 'backup draft', date: '' }]);
  const { backup } = createInspectionBackup();
  saveStore(key, []);
  const preview = previewInspectionRestore(backup);
  saveStore(key, [{ title: 'local draft', date: '' }]);
  const result = applyInspectionRestore(backup, preview);
  assert.equal(result.status, 'changed');
  assert.deepEqual(readStoredRecords(key).records, [{ title: 'local draft', date: '' }]);
  assert.equal(applyInspectionRestore(backup, result.preview).status, 'ok');
  assert.equal(readStoredRecords(key).records.length, 2);
});

test('inspection backup protects newer complete drafts with the same identifier', (t) => {
  const storage = mockInspectionStorage(t);
  const key = 'electrohub_drafts';
  const draft = {
    id: 'draft-1', title: 'fixture', date: '14.12.2026', units: [], columns: [],
    items: [], dateValues: [], signatureUrl: '', formId: 'form-1', tech: 'fixture',
    createdAt: '2026-12-14T00:00:00Z', updatedAt: '2026-12-14T00:00:00Z', schemaVersion: 1,
  };
  saveStore(key, [draft]);
  const { backup } = createInspectionBackup();
  storage.values.clear();
  assert.equal(applyInspectionRestore(backup, previewInspectionRestore(backup)).status, 'ok');
  assert.deepEqual(readStoredRecords(key).records, [draft]);
  const changed = { ...draft, notes: 'updated in this browser' };
  saveStore(key, [changed]);
  assert.equal(previewInspectionRestore(backup).status, 'fileConflict');
  assert.deepEqual(readStoredRecords(key).records, [changed]);
});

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
  const homeJsx = fs.readFileSync(path.join(ROOT_DIR, 'src', 'features', 'home', 'HomeScreen.jsx'), 'utf8');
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
  } = await import('../src/features/schedule/scheduleModel.js');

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

test('quarterly calendar maps every non-empty activity across all 4 quarters and 12 months with zero loss or duplication', async () => {
  const content = loadContent();
  const {
    QUARTER_ORDER,
    buildNormalizedSchedule,
    buildQuarterCalendar,
  } = await import('../src/features/schedule/scheduleModel.js');

  const model = buildNormalizedSchedule(content);
  let totalSourceEvents = 0;
  let totalCalendarEvents = 0;

  for (const qKey of QUARTER_ORDER) {
    const qCal = buildQuarterCalendar(model, qKey);
    assert.ok(qCal, `quarter ${qKey} calendar must exist`);
    assert.equal(qCal.months.length, 3, `quarter ${qKey} must have 3 months`);

    for (const mCal of qCal.months) {
      const seenKeys = new Set();
      const allEntries = [
        ...mCal.weeks[1],
        ...mCal.weeks[2],
        ...mCal.weeks[3],
        ...mCal.weeks[4],
        ...mCal.unassigned,
      ];

      for (const entry of allEntries) {
        assert.ok(!seenKeys.has(entry.entryKey), `duplicate entry key ${entry.entryKey}`);
        seenKeys.add(entry.entryKey);
        totalCalendarEvents += entry.events.length;
      }

      // Compare against raw source cells for this month
      for (const group of model.groups) {
        const cell = group.cells[mCal.monthIndex];
        if (!cell.isEmpty) {
          totalSourceEvents += cell.events.length;
          for (const ev of cell.events) {
            const bucket = ev.week ? mCal.weeks[ev.week] : mCal.unassigned;
            const found = bucket.find((e) => e.groupName === group.name);
            assert.ok(
              found,
              `missing activity for ${group.name} in month ${mCal.monthName} week ${ev.week ?? 'unassigned'}`
            );
            if (ev.frequency) {
              assert.ok(found.dots.includes(ev.frequency), `missing frequency dot ${ev.frequency} for ${group.name}`);
            }
            if (ev.hasExternal) {
              assert.ok(found.dots.includes('external'), `missing external dot for ${group.name}`);
            }
          }
        }
      }
    }
  }

  assert.equal(totalCalendarEvents, totalSourceEvents, 'calendar must preserve 100% of scheduled events with zero loss or duplication');
  assert.ok(totalCalendarEvents > 60, 'must cover full annual schedule dataset');

  // Verify specific combined & edge-case assignments
  const q1 = buildQuarterCalendar(model, 'q1');
  assert.equal(q1.hasUnassignedInQuarter, true, 'Q1 February has unassigned-week Elevators safety check');
  assert.equal(q1.months[1].unassigned[0].groupName, 'מעליות');
  assert.deepEqual(q1.months[1].unassigned[0].dots, ['external']);

  const q2 = buildQuarterCalendar(model, 'q2');
  const junLifts = q2.months[2].weeks[2].find((e) => e.groupName === 'מנופים');
  assert.deepEqual(junLifts.dots, ['monthly', 'external']);

  const q3 = buildQuarterCalendar(model, 'q3');
  const sepMiele = q3.months[2].weeks[2].find((e) => e.groupName === 'MIELE');
  assert.deepEqual(sepMiele.dots, ['annual', 'external']);

  const q4 = buildQuarterCalendar(model, 'q4');
  assert.equal(q4.months[2].weeks[2].some((e) => e.groupName === 'MIELE'), true);
  assert.equal(q4.months[2].weeks[3].some((e) => e.groupName === 'MIELE'), true);
  const decAuto = q4.months[2].weeks[4].find((e) => e.groupName === 'אוטוקלבים');
  assert.deepEqual(decAuto.dots, ['monthly', 'external']);
});

test('persistent application shell and single dynamic content area are wired cleanly without duplication', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  const headerJsx = fs.readFileSync(path.join(ROOT_DIR, 'src', 'shared', 'components', 'PersistentShellHeader.jsx'), 'utf8');
  const homeJsx = fs.readFileSync(path.join(ROOT_DIR, 'src', 'features', 'home', 'HomeScreen.jsx'), 'utf8');
  const entryJsx = fs.readFileSync(path.join(ROOT_DIR, 'src', 'home-entry.jsx'), 'utf8');

  // Shared persistent header sits once above the single dynamic content region
  const shellIdx = html.indexOf('id="persistent-shell-header-root"');
  const dynamicIdx = html.indexOf('id="dynamic-content-region"');
  assert.ok(shellIdx > 0, 'index.html must mount #persistent-shell-header-root');
  assert.ok(dynamicIdx > shellIdx, '#dynamic-content-region must appear directly after #persistent-shell-header-root');

  // Redundant full-width secondary context toolbar and duplicate search button are removed
  assert.ok(!html.includes('id="breadcrumb-bar"'), 'index.html must not contain legacy #breadcrumb-bar');
  assert.ok(!html.includes('id="smart-search-trigger"'), 'index.html must not contain duplicate #smart-search-trigger');

  // Discreet notifications bell is preserved inside the top navigation bar
  const headerStart = html.indexOf('id="desktop-top-header"');
  const headerEnd = html.indexOf('</header>', headerStart);
  const bellIdx = html.indexOf('id="bell-btn"');
  assert.ok(bellIdx > headerStart && bellIdx < headerEnd, '#bell-btn must live inside #desktop-top-header');

  // Compact nested-route breadcrumbs live inside #view-branch
  const branchStart = html.indexOf('id="view-branch"');
  const branchContextIdx = html.indexOf('id="branch-context-nav"');
  assert.ok(branchContextIdx > branchStart, '#branch-context-nav must live inside #view-branch');

  // Homepage no longer appends embedded schedule underneath the HUD
  assert.ok(!html.includes("classList.add('flex', 'rx-embedded-tab')"), 'navigateTo must not append rx-embedded-tab under #view-home');

  // Logo & global search live solely in PersistentShellHeader, never duplicated in HomeScreen
  assert.ok(headerJsx.includes('<ElectroHubLogo'), 'PersistentShellHeader must render ElectroHubLogo');
  assert.ok(headerJsx.includes('id="rx-search"'), 'PersistentShellHeader must render #rx-search');
  assert.ok(!homeJsx.includes('<ElectroHubLogo'), 'HomeScreen must not duplicate ElectroHubLogo');
  assert.ok(!homeJsx.includes('id="rx-search"'), 'HomeScreen must not duplicate #rx-search');

  // Entry mounts PersistentShellHeader once and unmounts HomeScreen off the home route
  assert.ok(entryJsx.includes('PersistentShellHeader'), 'home-entry.jsx must mount PersistentShellHeader');
  assert.ok(entryJsx.includes('isHomeActive ? <HomeScreen /> : null'), 'home-entry.jsx must unmount HomeScreen when leaving home');
  assert.ok(entryJsx.includes('DesignTokensStudio'), 'home-entry.jsx must mount DesignTokensStudio');
  assert.ok(html.includes('id="design-tokens-studio-root"'), 'index.html must mount #design-tokens-studio-root inside #view-settings');
});

test('floating central navigation bar exposes exact 8 text-only pages without icons', () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  const navJs = fs.readFileSync(path.join(ROOT_DIR, 'src', 'core', 'navigation.js'), 'utf8');
  for (const label of [
    'בית',
    'לוח טיפולים',
    'ביקורות ותחזוקה',
    'ציוד ומכונות',
    'תקלות ופתרונות',
    'אנשי קשר',
    'מסמכים',
    'הגדרות',
  ]) {
    assert.ok(navJs.includes(`label: '${label}'`), `PRIMARY_NAV_PAGES must include "${label}"`);
  }
  assert.ok(!navJs.includes('HUD_NAV_ICONS'), 'floating nav tabs must be text-only without HUD_NAV_ICONS');
  assert.ok(html.includes('id="activePill"'), 'floating nav bar must include sliding #activePill indicator');
});

test('smartSearch deduplicates single-unit physical equipment, preserves distinct machines, and counts accurately', async () => {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'content.js'), 'utf8'), ctx);
  const content = ctx.window.ELECTROHUB_CONTENT;
  const { querySearchIndex, formatSearchCount } = await import('../src/features/search/smartSearch.js');

  // 18030131 must return 1 unified result with name, serial, location, and manufacturer
  const res1803 = querySearchIndex('18030131', 'all', 20, content);
  assert.equal(res1803.totalCount, 1, '18030131 must return exactly 1 unified result');
  assert.equal(res1803.matches.length, 1);
  assert.equal(res1803.matches[0].badge, '18030131');
  assert.ok(res1803.matches[0].subtitle.includes('Tuttnauer'), 'unified result must include manufacturer');
  assert.equal(res1803.matches[0].navTarget?.serial, '18030131');

  // Distinct physical machines (Miele 1, 2, 3) must remain separate
  const resMiele = querySearchIndex('Miele', 'equipment', 20, content);
  assert.ok(resMiele.totalCount >= 3, 'distinct Miele machines must not be merged');

  // Pre-truncation totalCount and hasMore
  const resLimited = querySearchIndex('א', 'all', 5, content);
  assert.ok(resLimited.totalCount > 5, 'test query should have more than 5 total matches');
  assert.equal(resLimited.matches.length, 5);
  assert.equal(resLimited.hasMore, true);

  // Hebrew singular/plural formatting
  assert.equal(formatSearchCount(0), 'לא נמצאו תוצאות');
  assert.equal(formatSearchCount(1), 'נמצאה תוצאה אחת');
  assert.equal(formatSearchCount(2), 'נמצאו 2 תוצאות');
  assert.equal(formatSearchCount(15), 'נמצאו 15 תוצאות');
});

test('formatTechnicalMeta isolates LTR sequences and crossLinks resolves verified vendors & documents', async () => {
  const { formatTechnicalMeta, formatDateOnly } = await import('../src/shared/utils/formatters.js');
  const { findMatchingContact, findMatchingDocument } = await import('../src/shared/utils/crossLinks.js');

  const metaHtml = formatTechnicalMeta('1. לחץ עד Context menu. 2. Change operation level → תוכנית D');
  assert.ok(metaHtml.includes('dir="ltr"') && metaHtml.includes('unicode-bidi: isolate'), 'English controller paths must be BiDi-isolated');
  assert.ok(/^\d{2}\/\d{2}\/\d{4}$/.test(formatDateOnly()), 'formatDateOnly must use dd/mm/yyyy format');

  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT_DIR, 'content.js'), 'utf8'), ctx);
  const content = ctx.window.ELECTROHUB_CONTENT;

  const mieleContact = findMatchingContact('מכונה לשטיפת כלים Miele', content);
  assert.equal(mieleContact?.title, 'יגב');

  const autoclaveDoc = findMatchingDocument('אוטוקלב חדר ניתוח', content);
  assert.ok(autoclaveDoc && autoclaveDoc.title.includes('אוטוקלב'));
});

test('Design Tokens registry covers all 9 categories, sanitizes CSS, and round-trips JSON cleanly', async () => {
  const {
    TOKEN_CATEGORIES,
    DESIGN_TOKEN_SCHEMA,
    TOKEN_MAP,
    createDefaultTokenState,
    buildTokenCssText,
    sanitizeTokenValue,
    exportTokenStateToJson,
    parseImportedTokenJson,
  } = await import('../src/features/settings/tokens/designTokens.js');

  const categoryIds = TOKEN_CATEGORIES.map((c) => c.id);
  assert.deepEqual(categoryIds, [
    'colors',
    'typography',
    'spacing',
    'sizing',
    'radius',
    'borders',
    'shadows',
    'motion',
    'themes',
  ]);

  const defaults = createDefaultTokenState();
  assert.equal(buildTokenCssText(defaults, 'core'), '', 'unmodified defaults must produce empty CSS override');

  // Verify sanitization blocks CSS injection
  assert.equal(sanitizeTokenValue(TOKEN_MAP['--eh-accent'], '#ff0000; body { display: none }'), null);
  assert.equal(sanitizeTokenValue(TOKEN_MAP['--eh-font-sans'], 'url(javascript:alert(1))'), null);
  assert.equal(sanitizeTokenValue(TOKEN_MAP['--eh-accent'], '#123456'), '#123456');

  // Verify independent light/dark overrides and JSON round-trip
  const custom = createDefaultTokenState();
  custom.global['--eh-radius-inner'] = '18px';
  custom.light['--eh-bg-primary'] = '#FFFFFF';
  custom.dark['--eh-bg-primary'] = '#05080F';

  const css = buildTokenCssText(custom, 'core');
  assert.ok(css.includes('--eh-radius-inner: 18px;'), 'CSS must include global override');
  assert.ok(css.includes('--eh-bg-primary: #FFFFFF;'), 'CSS must include light override');
  assert.ok(css.includes('--eh-light-bg: #FFFFFF;'), 'CSS must sync light Tailwind alias');
  assert.ok(css.includes('html.dark') && css.includes('--eh-bg-primary: #05080F;'), 'CSS must include dark override');
  assert.ok(css.includes('--eh-dark-bg: #05080F;'), 'CSS must sync dark Tailwind alias');

  const json = exportTokenStateToJson(custom, 'core');
  const imported = parseImportedTokenJson(json, 'core');
  assert.equal(imported.ok, true);
  assert.equal(imported.state.global['--eh-radius-inner'], '18px');
  assert.equal(imported.state.light['--eh-bg-primary'], '#FFFFFF');
  assert.equal(imported.state.dark['--eh-bg-primary'], '#05080F');
  assert.ok(DESIGN_TOKEN_SCHEMA.length >= 40, 'schema must expose comprehensive design tokens');
});

test('modular stylesheets, theme presets, and clean index.html shell stay synchronized', async () => {
  const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  const tokensCss = fs.readFileSync(path.join(ROOT_DIR, 'src', 'styles', 'tokens.css'), 'utf8');
  const themesCss = fs.readFileSync(path.join(ROOT_DIR, 'src', 'styles', 'themes.css'), 'utf8');
  const { DESIGN_TOKEN_SCHEMA, REACTOR_THEME_PRESETS, createDefaultTokenState, buildTokenCssText } =
    await import('../src/features/settings/tokens/designTokens.js');

  // index.html stays a lean shell without inline <style> blocks
  assert.ok(!html.includes('<style>'), 'index.html must not contain monolithic inline <style> blocks');
  assert.ok(html.includes('src/app-entry.js'), 'index.html must load src/app-entry.js');

  // Every canonical token in schema is declared across the modular token layer (tokens.css + themes.css)
  const combinedTokenCss = `${tokensCss}\n${themesCss}`;
  for (const def of DESIGN_TOKEN_SCHEMA) {
    assert.ok(combinedTokenCss.includes(`${def.id}:`), `tokens.css/themes.css must declare default for ${def.id}`);
  }

  // All 6 Reactor presets, dark core override, and dynamic --eh-energy binding exist in themes.css
  for (const presetId of Object.keys(REACTOR_THEME_PRESETS)) {
    assert.ok(
      themesCss.includes(`[data-eh-theme="${presetId}"]`),
      `themes.css must define preset "${presetId}"`
    );
  }
  assert.ok(
    themesCss.includes('html.dark[data-eh-theme="core"]'),
    'themes.css must explicitly define html.dark[data-eh-theme="core"]'
  );
  assert.ok(
    themesCss.includes('--eh-energy: var(--eh-external)'),
    'themes.css must keep --eh-energy dynamically synced with --eh-external'
  );

  // Studio CSS overrides use html:root / html.dark:root selectors to beat base/theme defaults
  const sample = createDefaultTokenState();
  sample.light['--eh-accent'] = '#004488';
  sample.dark['--eh-accent'] = '#33CCFF';
  const overrideCss = buildTokenCssText(sample, 'core');
  assert.ok(overrideCss.includes('html:root, html:root[data-eh-theme]'), 'light accent overrides must target html:root[data-eh-theme]');
  assert.ok(overrideCss.includes('html.dark:root, html.dark:root[data-eh-theme]'), 'dark accent overrides must target html.dark:root[data-eh-theme]');
});




