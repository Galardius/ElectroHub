import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { INITIAL_CONTACTS } from '../data/contacts';
import { DOCUMENT_TEMPLATES } from '../data/documents';
import { INITIAL_EQUIPMENT } from '../data/equipment';
import { INITIAL_FAULTS } from '../data/faults';
import {
  EQUIPMENT_SCHEDULE_ORDER,
  FREQUENCY_META,
  INITIAL_MAINTENANCE_RULES,
} from '../data/maintenance';
import {
  countByFrequency,
  getMonthScheduleSummary,
  getMonthsForQuarter,
  getQuarterForMonth,
  projectSchedule,
  stepPeriod,
} from './scheduleEngine';
import { searchSite } from './searchEngine';
import {
  createDefaultState,
  deriveAccentLight,
  hexToRgbString,
  isValidHexColor,
  isValidPinFormat,
  parseImportedBackup,
  serializeBackupForExport,
  verifyPin,
} from './storage';

test('schedule engine projects recurring rules forward across arbitrary years and quarters', () => {
  const q1_2027 = projectSchedule(INITIAL_MAINTENANCE_RULES, {
    year: 2027,
    quarter: 1,
    frequency: 'all',
  });
  assert.ok(q1_2027.length > 0);
  assert.ok(q1_2027.every((item) => item.year === 2027 && item.quarter === 1));

  const annual2029 = projectSchedule(INITIAL_MAINTENANCE_RULES, {
    year: 2029,
    quarter: 'all',
    frequency: 'annual',
  });
  assert.equal(annual2029.length, 3);
  assert.ok(annual2029.every((item) => item.year === 2029 && item.frequency === 'annual'));

  const counts = countByFrequency(q1_2027);
  // Q1 monthly: Autoclaves [1,2] + Water Pumps [1,2] + Air Compressors [1,2] = 6 (March is quarterly)
  assert.equal(counts.monthly, 6);
  assert.ok(counts.quarterly > 0);
  assert.equal(counts.external, 1); // Elevators Jan certified inspector
});

test('hospital maintenance rules enforce exact overrides for elevators, lifts, terminals, and colors', () => {
  const all2027 = projectSchedule(INITIAL_MAINTENANCE_RULES, {
    year: 2027,
    quarter: 'all',
    frequency: 'all',
  });

  // All 12 real hospital equipment systems are represented
  const systemsInRules = new Set(INITIAL_MAINTENANCE_RULES.map((r) => r.system));
  assert.equal(EQUIPMENT_SCHEDULE_ORDER.length, 12);
  for (const sys of EQUIPMENT_SCHEDULE_ORDER) {
    assert.ok(systemsInRules.has(sys), `Missing schedule system: ${sys}`);
  }

  // Elevators: certified inspector every 6 months ONLY (external / purple, Jan & Jul)
  const elevators = all2027.filter((o) => o.system === 'מעליות');
  assert.deepEqual(
    elevators.map((o) => o.month),
    [1, 7]
  );
  assert.ok(elevators.every((o) => o.frequency === 'external'));

  // Patient lifts: certified inspector every 12 months ONLY (external / purple, Jun)
  const lifts = all2027.filter((o) => o.system === 'מנופים');
  assert.deepEqual(
    lifts.map((o) => o.month),
    [6]
  );
  assert.ok(lifts.every((o) => o.frequency === 'external'));

  // Terminals: quarterly ONLY (yellow, Mar/Jun/Sep/Dec)
  const terminals = all2027.filter((o) => o.system === 'טרמינלים');
  assert.deepEqual(
    terminals.map((o) => o.month),
    [3, 6, 9, 12]
  );
  assert.ok(terminals.every((o) => o.frequency === 'quarterly'));

  // Autoclaves: chemical cleaning in Nov (W1-W3) & validation in Dec (W1-W3)
  const acNovExt = all2027.filter(
    (o) => o.system === 'אוטוקלבים' && o.month === 11 && o.frequency === 'external'
  );
  assert.equal(acNovExt.length, 3);
  const acDecExt = all2027.filter(
    (o) => o.system === 'אוטוקלבים' && o.month === 12 && o.frequency === 'external'
  );
  assert.equal(acDecExt.length, 3);

  // Color palette check: quarterly yellow, external purple
  assert.equal(FREQUENCY_META.quarterly.colorHex, '#eab308');
  assert.equal(FREQUENCY_META.external.colorHex, '#a855f7');
});

test('quarter navigation steps cleanly across year boundaries', () => {
  assert.deepEqual(stepPeriod(2026, 4, 1), { year: 2027, quarter: 1 });
  assert.deepEqual(stepPeriod(2026, 1, -1), { year: 2025, quarter: 4 });
  assert.equal(getQuarterForMonth(11), 4);
  assert.deepEqual(getMonthsForQuarter(2), [4, 5, 6]);
});

test('site search finds faults by LTR code, equipment by serial, and contacts by vendor', () => {
  const defaults = createDefaultState();

  const faultMatches = searchSite('F2082', defaults.data, DOCUMENT_TEMPLATES);
  assert.ok(faultMatches.some((r) => r.type === 'fault' && r.code === 'F2082'));

  const alarmMatches = searchSite('ALARM 61', defaults.data, DOCUMENT_TEMPLATES);
  assert.ok(alarmMatches.some((r) => r.type === 'fault' && r.code === 'ALARM 61'));

  assert.equal(INITIAL_FAULTS.length, 27);
  const faultChapters = new Set(INITIAL_FAULTS.map((f) => f.system));
  for (const ch of ['אספקה סטרילית', 'מטבח', 'מרכז שיקום', 'מרפאת שיניים בסיכון', 'מיטות אשפוז']) {
    assert.ok(faultChapters.has(ch), `Missing fault chapter: ${ch}`);
  }

  const eqMatches = searchSite('17120550', defaults.data, DOCUMENT_TEMPLATES);
  assert.ok(eqMatches.some((r) => r.type === 'equipment' && r.code === 'EQ-AC-01'));

  const mieleSerialMatch = searchSite('74404730', defaults.data, DOCUMENT_TEMPLATES);
  assert.ok(mieleSerialMatch.some((r) => r.type === 'equipment' && r.code === 'EQ-ML-02'));

  const vendorMatches = searchSite('טוטנאור', defaults.data, DOCUMENT_TEMPLATES);
  assert.ok(vendorMatches.some((r) => r.type === 'contact'));

  for (const vendor of ['אלקטרה', 'יגב', 'אוטומציה ירוחם', 'זוהר דליה']) {
    const res = searchSite(vendor, defaults.data, DOCUMENT_TEMPLATES);
    assert.ok(
      res.some((r) => r.type === 'contact'),
      `Expected real hospital contact match for ${vendor}`
    );
  }
  assert.equal(INITIAL_CONTACTS.length, 19);

  for (const docTerm of ['שוטפי סירים', 'מדחסי אוויר', 'T-TOP']) {
    const res = searchSite(docTerm, defaults.data, DOCUMENT_TEMPLATES);
    assert.ok(
      res.some((r) => r.type === 'document'),
      `Expected document search match for ${docTerm}`
    );
  }
});

test('document templates cover all 9 hospital inspection forms, autoclave guide, and annual schedule', () => {
  assert.equal(DOCUMENT_TEMPLATES.length, 11);

  const byId = new Map(DOCUMENT_TEMPLATES.map((d) => [d.id, d]));

  const autoclaves = byId.get('doc-autoclaves');
  assert.ok(autoclaves && autoclaves.subForms?.length === 3);
  assert.deepEqual(
    autoclaves.subForms.map((s) => s.frequencyLabel),
    ['חודשי', 'תלת־חודשי', 'שנתי']
  );

  const miele = byId.get('doc-miele');
  assert.ok(miele && miele.subForms?.length === 2);
  assert.equal(miele.subForms[1].columns[0].kind, 'date');

  const lamber = byId.get('doc-lamber');
  assert.equal(lamber?.subForms?.[0].rows?.length, 18);

  const pumps = byId.get('doc-pumps');
  assert.equal(pumps?.subForms?.[0].rows?.length, 13);

  const terminals = byId.get('doc-terminals');
  assert.equal(terminals?.subForms?.[0].rows?.length, 13);

  const lifts = byId.get('doc-lifts');
  assert.equal(lifts?.subForms?.[0].rows?.length, 13);
  assert.equal(lifts?.subForms?.[0].columns[0].kind, 'dual-count');

  const guide = byId.get('doc-autoclave-guide');
  assert.equal(guide?.type, 'guide');
  assert.equal(guide?.guideSteps?.length, 8);
});

test('all 12 hospital equipment systems have transparent PNG icons, descriptions, and valid document links', () => {
  assert.equal(INITIAL_EQUIPMENT.length, 12);
  const docIds = new Set(DOCUMENT_TEMPLATES.map((d) => d.id));
  const publicRoot = path.resolve(process.cwd(), 'public');

  for (const eq of INITIAL_EQUIPMENT) {
    assert.ok(eq.iconPath && eq.iconPath.endsWith('.png'), `Missing PNG iconPath for ${eq.id}`);
    const fullPngPath = path.join(publicRoot, eq.iconPath.replace(/^\//, ''));
    assert.ok(fs.existsSync(fullPngPath), `PNG icon missing on disk: ${fullPngPath}`);
    assert.ok(eq.description && eq.description.length > 20, `Missing description for ${eq.id}`);
    assert.ok(
      eq.linkedDocId && docIds.has(eq.linkedDocId),
      `Invalid linkedDocId "${eq.linkedDocId}" for ${eq.id}`
    );
  }
});

test('PIN verification enforces immutable 7294 PIN and JSON backup import/export validation works strictly', () => {
  assert.equal(verifyPin('7294', '7294'), true);
  assert.equal(verifyPin('1234', '7294'), false);
  assert.equal(verifyPin('0000', '7294'), false);
  assert.equal(isValidPinFormat('7294'), true);
  assert.equal(isValidPinFormat('12a4'), false);
  assert.equal(hexToRgbString('#ff5a00'), '255, 90, 0');

  const defaults = createDefaultState();
  assert.equal(defaults.pin, '7294');
  defaults.appearance.accentColor = '#2563eb';
  const serialized = JSON.stringify(defaults);
  const parsed = parseImportedBackup(serialized);
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.state.pin, '7294');
    assert.equal(parsed.state.appearance.accentColor, '#2563eb');
    assert.equal(parsed.state.data.equipment.length, defaults.data.equipment.length);
  }

  const bad = parseImportedBackup('{broken-json');
  assert.equal(bad.ok, false);
});

test('backup export strips plain-text PIN and import keeps immutable 7294 PIN while sanitizing malformed items', () => {
  const defaults = createDefaultState();
  const exported = serializeBackupForExport(defaults);
  assert.equal(exported.includes('7294'), false);

  const restored = parseImportedBackup(exported, '9999');
  assert.equal(restored.ok, true);
  if (restored.ok) {
    assert.equal(restored.state.pin, '7294');
  }

  const corrupted = JSON.stringify({
    appearance: { theme: 'invalid-theme', glassBlur: 999, accentColor: 'not-hex' },
    data: {
      equipment: [
        { id: 'x', name: 'משאבה', maintenanceFrequency: 'unknown', moduleId: 'bad-mod' },
        { broken: true },
      ],
      faults: [{ id: 'f1', code: 'E-99', title: 'תקלה', severity: 'extreme' }],
    },
  });
  const sanitized = parseImportedBackup(corrupted);
  assert.equal(sanitized.ok, true);
  if (sanitized.ok) {
    assert.equal(sanitized.state.appearance.theme, 'light');
    assert.equal(sanitized.state.appearance.glassBlur, 28);
    assert.equal(sanitized.state.data.equipment.length, 1);
    assert.equal(sanitized.state.data.equipment[0].maintenanceFrequency, 'quarterly');
    assert.equal(sanitized.state.data.equipment[0].moduleId, 'autoclave');
    assert.equal(sanitized.state.data.faults[0].severity, 'medium');
    assert.ok(sanitized.state.data.faults[0].onCallDuty.safeActions.length > 0);
  }
});

test('monthly schedule summary calculates total, completed, and remaining counts accurately', () => {
  const decBefore = getMonthScheduleSummary(INITIAL_MAINTENANCE_RULES, {}, 2026, 12);
  assert.ok(decBefore.total > 0);
  assert.equal(decBefore.completed, 0);
  assert.equal(decBefore.remaining, decBefore.total);

  const firstKey = decBefore.occurrences[0].occurrenceKey;
  const secondKey = decBefore.occurrences[1].occurrenceKey;
  const decAfter = getMonthScheduleSummary(
    INITIAL_MAINTENANCE_RULES,
    { [firstKey]: '2026-12-01T08:00:00.000Z', [secondKey]: '2026-12-02T09:00:00.000Z' },
    2026,
    12
  );
  assert.equal(decAfter.total, decBefore.total);
  assert.equal(decAfter.completed, 2);
  assert.equal(decAfter.remaining, decBefore.total - 2);
});

test('HEX accent helper and expanded background presets validate and sanitize cleanly', () => {
  assert.equal(isValidHexColor('#FF5A00'), true);
  assert.equal(isValidHexColor('#2563eb'), true);
  assert.equal(isValidHexColor('#123'), false);
  assert.equal(isValidHexColor('ff5a00'), false);

  const light = deriveAccentLight('#000000');
  assert.equal(isValidHexColor(light), true);
  assert.notEqual(light, '#000000');

  const customState = createDefaultState();
  customState.appearance.darkBgPreset = 'oled';
  customState.appearance.lightBgPreset = 'mint';
  const parsed = parseImportedBackup(JSON.stringify(customState));
  assert.equal(parsed.ok, true);
  if (parsed.ok) {
    assert.equal(parsed.state.appearance.darkBgPreset, 'oled');
    assert.equal(parsed.state.appearance.lightBgPreset, 'mint');
  }
});
