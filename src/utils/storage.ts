import { INITIAL_CONTACTS } from '../data/contacts';
import { INITIAL_EQUIPMENT } from '../data/equipment';
import { INITIAL_FAULTS } from '../data/faults';
import { INITIAL_MAINTENANCE_RULES } from '../data/maintenance';
import { INITIAL_HOME_MODULES } from '../data/modules';
import {
  AppearanceSettings,
  ContactItem,
  ElectroHubPersistedState,
  EquipmentItem,
  FaultItem,
  HomeModuleConfig,
  InteractiveModuleId,
  MaintenanceFrequency,
  MaintenanceRule,
  NavSectionId,
} from '../types/electrohub';

export const STORAGE_KEY = 'electrohub_v2_5_faults';
const MIGRATE_FROM_KEYS = [
  'electrohub_v2_4_1_equipment',
  'electrohub_v2_4_equipment',
  'electrohub_v2_3_phase4_state',
  'electrohub_v2_2_phase1_state',
  'electrohub_v2_2_state',
  'electrohub_v2_1_state',
  'electrohub_v2_0_1_state',
] as const;
export const FIXED_PIN = '7294';
export const DEFAULT_PIN = FIXED_PIN;
export const DEFAULT_ACCENT_HEX = '#FF5A00';
export const DEFAULT_FREQUENCY_COLORS: Record<MaintenanceFrequency, string> = {
  monthly: '#10b981',
  quarterly: '#f59e0b',
  annual: '#0066ff',
  external: '#a855f7',
};
export const APP_VERSION = 'v2.5.1';

export const DARK_BG_PRESETS: Record<
  AppearanceSettings['darkBgPreset'],
  { label: string; primary: string; secondary: string; glass: string; glassStrong: string }
> = {
  obsidian: {
    label: 'אובסידיאן',
    primary: '#06080d',
    secondary: '#121722',
    glass: 'rgba(18, 23, 34, 0.88)',
    glassStrong: 'rgba(14, 18, 28, 0.95)',
  },
  slate: {
    label: 'צפחה כהה',
    primary: '#090f1d',
    secondary: '#172235',
    glass: 'rgba(24, 34, 52, 0.88)',
    glassStrong: 'rgba(15, 23, 42, 0.95)',
  },
  carbon: {
    label: 'פחם ניטרלי',
    primary: '#0b0b0e',
    secondary: '#19191f',
    glass: 'rgba(26, 26, 32, 0.90)',
    glassStrong: 'rgba(18, 18, 22, 0.96)',
  },
  midnight: {
    label: 'כחול לילה',
    primary: '#070d19',
    secondary: '#131d31',
    glass: 'rgba(19, 29, 49, 0.88)',
    glassStrong: 'rgba(12, 20, 36, 0.95)',
  },
  graphite: {
    label: 'גרפיט',
    primary: '#121418',
    secondary: '#1e2127',
    glass: 'rgba(30, 33, 39, 0.89)',
    glassStrong: 'rgba(22, 25, 30, 0.95)',
  },
  oled: {
    label: 'שחור OLED',
    primary: '#000000',
    secondary: '#0d0f14',
    glass: 'rgba(14, 16, 22, 0.90)',
    glassStrong: 'rgba(10, 12, 17, 0.96)',
  },
};

export const LIGHT_BG_PRESETS: Record<
  AppearanceSettings['lightBgPreset'],
  { label: string; primary: string; secondary: string; glass: string; glassStrong: string }
> = {
  architectural: {
    label: 'אפור ארכיטקטוני',
    primary: '#e8edf3',
    secondary: '#ffffff',
    glass: 'rgba(255, 255, 255, 0.94)',
    glassStrong: 'rgba(255, 255, 255, 0.97)',
  },
  cool: {
    label: 'אפור קר',
    primary: '#e2e9f1',
    secondary: '#f8fafc',
    glass: 'rgba(252, 253, 255, 0.95)',
    glassStrong: 'rgba(255, 255, 255, 0.98)',
  },
  paper: {
    label: 'לבן נקי',
    primary: '#efefef',
    secondary: '#ffffff',
    glass: 'rgba(255, 255, 255, 0.97)',
    glassStrong: 'rgba(255, 255, 255, 0.99)',
  },
  ivory: {
    label: 'שנהב חמים',
    primary: '#f3efe6',
    secondary: '#fffdf9',
    glass: 'rgba(255, 253, 248, 0.94)',
    glassStrong: 'rgba(255, 253, 250, 0.97)',
  },
  ice: {
    label: 'כחול קרח',
    primary: '#e6f0f8',
    secondary: '#ffffff',
    glass: 'rgba(249, 252, 255, 0.94)',
    glassStrong: 'rgba(255, 255, 255, 0.97)',
  },
  mint: {
    label: 'מנטה טכנית',
    primary: '#e8f2ee',
    secondary: '#ffffff',
    glass: 'rgba(248, 253, 251, 0.94)',
    glassStrong: 'rgba(255, 255, 255, 0.97)',
  },
};

export function createDefaultAppearance(): AppearanceSettings {
  return {
    theme: 'light',
    accentColor: '#ff5a00',
    accentLight: '#ff7a1a',
    frequencyColors: { ...DEFAULT_FREQUENCY_COLORS },
    darkBgPreset: 'obsidian',
    lightBgPreset: 'architectural',
    primaryFont: 'Heebo',
    monoFont: 'JetBrains Mono',
    fontSize: 'md',
    radiusPreset: 'balanced',
    borderWidth: 1,
    glassBlur: 18,
    glowStrength: 0.35,
    animationsEnabled: true,
  };
}

export function createDefaultState(): ElectroHubPersistedState {
  return {
    version: APP_VERSION,
    pin: DEFAULT_PIN,
    appearance: createDefaultAppearance(),
    data: {
      equipment: INITIAL_EQUIPMENT,
      maintenanceRules: INITIAL_MAINTENANCE_RULES,
      faults: INITIAL_FAULTS,
      contacts: INITIAL_CONTACTS,
      homeModules: INITIAL_HOME_MODULES,
      completedOccurrences: {},
    },
  };
}

export function isValidHexColor(hex: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(hex.trim());
}

export function deriveAccentLight(hex: string): string {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return '#ff7a1a';
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const blend = (c: number) => Math.min(255, Math.round(c + (255 - c) * 0.16));
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(blend(r))}${toHex(blend(g))}${toHex(blend(b))}`;
}

export function hexToRgbString(hex: string): string {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    return '255, 90, 0';
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

export function verifyPin(input: string, _currentPin?: string): boolean {
  return input.trim() === FIXED_PIN;
}

export function isValidPinFormat(pin: string): boolean {
  return /^\d{4,8}$/.test(pin.trim());
}

const VALID_FREQUENCIES: readonly MaintenanceFrequency[] = [
  'monthly',
  'quarterly',
  'annual',
  'external',
];

const VALID_MODULE_IDS: readonly InteractiveModuleId[] = [
  'autoclave',
  'hot-water-pumps',
  'miele',
  'ultrasonic',
  'elevators',
  'kitchen',
];

const VALID_SECTIONS: readonly NavSectionId[] = [
  'home',
  'schedule',
  'faults',
  'equipment',
  'contacts',
  'documents',
];

const VALID_SEVERITIES = ['high', 'medium', 'low'] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function asNonEmptyString(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function asStringArray(value: unknown, fallback: string[]): string[] {
  if (!Array.isArray(value)) return fallback;
  const cleaned = value
    .filter((entry): entry is string => typeof entry === 'string' && entry.trim().length > 0)
    .map((entry) => entry.trim());
  return cleaned.length > 0 ? cleaned : fallback;
}

function sanitizeAppearance(raw: unknown, defaults: AppearanceSettings): AppearanceSettings {
  if (!isRecord(raw)) return defaults;
  const theme = raw.theme === 'light' || raw.theme === 'dark' ? raw.theme : defaults.theme;
  const accentColor =
    typeof raw.accentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.accentColor.trim())
      ? raw.accentColor.trim()
      : defaults.accentColor;
  const accentLight =
    typeof raw.accentLight === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.accentLight.trim())
      ? raw.accentLight.trim()
      : accentColor;
  const darkBgPreset =
    typeof raw.darkBgPreset === 'string' && raw.darkBgPreset in DARK_BG_PRESETS
      ? (raw.darkBgPreset as AppearanceSettings['darkBgPreset'])
      : defaults.darkBgPreset;
  const lightBgPreset =
    typeof raw.lightBgPreset === 'string' && raw.lightBgPreset in LIGHT_BG_PRESETS
      ? (raw.lightBgPreset as AppearanceSettings['lightBgPreset'])
      : defaults.lightBgPreset;
  const primaryFont =
    raw.primaryFont === 'Heebo' || raw.primaryFont === 'Assistant' || raw.primaryFont === 'Rubik'
      ? raw.primaryFont
      : defaults.primaryFont;
  const monoFont =
    raw.monoFont === 'JetBrains Mono' ||
    raw.monoFont === 'Space Mono' ||
    raw.monoFont === 'Fira Code'
      ? raw.monoFont
      : defaults.monoFont;
  const fontSize =
    raw.fontSize === 'sm' || raw.fontSize === 'md' || raw.fontSize === 'lg'
      ? raw.fontSize
      : defaults.fontSize;
  const radiusPreset =
    raw.radiusPreset === 'square' ||
    raw.radiusPreset === 'balanced' ||
    raw.radiusPreset === 'rounded'
      ? raw.radiusPreset
      : defaults.radiusPreset;
  const borderWidth =
    raw.borderWidth === 1 || raw.borderWidth === 1.5 || raw.borderWidth === 2
      ? raw.borderWidth
      : defaults.borderWidth;
  const glassBlur =
    typeof raw.glassBlur === 'number' && Number.isFinite(raw.glassBlur)
      ? Math.min(28, Math.max(4, Math.round(raw.glassBlur)))
      : defaults.glassBlur;
  const glowStrength =
    typeof raw.glowStrength === 'number' && Number.isFinite(raw.glowStrength)
      ? Math.min(1, Math.max(0, Number(raw.glowStrength.toFixed(2))))
      : defaults.glowStrength;
  const animationsEnabled =
    typeof raw.animationsEnabled === 'boolean'
      ? raw.animationsEnabled
      : defaults.animationsEnabled;

  const rawFreqColors = isRecord(raw.frequencyColors) ? raw.frequencyColors : {};
  const frequencyColors: Record<MaintenanceFrequency, string> = {
    monthly:
      typeof rawFreqColors.monthly === 'string' && isValidHexColor(rawFreqColors.monthly)
        ? rawFreqColors.monthly.trim().toLowerCase()
        : defaults.frequencyColors.monthly,
    quarterly:
      typeof rawFreqColors.quarterly === 'string' && isValidHexColor(rawFreqColors.quarterly)
        ? rawFreqColors.quarterly.trim().toLowerCase()
        : defaults.frequencyColors.quarterly,
    annual:
      typeof rawFreqColors.annual === 'string' && isValidHexColor(rawFreqColors.annual)
        ? rawFreqColors.annual.trim().toLowerCase()
        : defaults.frequencyColors.annual,
    external:
      typeof rawFreqColors.external === 'string' && isValidHexColor(rawFreqColors.external)
        ? rawFreqColors.external.trim().toLowerCase()
        : defaults.frequencyColors.external,
  };

  return {
    theme,
    accentColor,
    accentLight,
    frequencyColors,
    darkBgPreset,
    lightBgPreset,
    primaryFont,
    monoFont,
    fontSize,
    radiusPreset,
    borderWidth,
    glassBlur,
    glowStrength,
    animationsEnabled,
  };
}

function sanitizeEquipment(raw: unknown, fallback: EquipmentItem[]): EquipmentItem[] {
  if (!Array.isArray(raw)) return fallback;
  const result: EquipmentItem[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!isRecord(item)) continue;
    const name = asNonEmptyString(item.name);
    if (!name) continue;
    const freq = VALID_FREQUENCIES.includes(item.maintenanceFrequency as MaintenanceFrequency)
      ? (item.maintenanceFrequency as MaintenanceFrequency)
      : 'quarterly';
    const modId = VALID_MODULE_IDS.includes(item.moduleId as InteractiveModuleId)
      ? (item.moduleId as InteractiveModuleId)
      : 'autoclave';
    const specs = Array.isArray(item.specs)
      ? item.specs
          .filter(
            (s): s is Record<string, unknown> =>
              isRecord(s) && typeof s.label === 'string' && typeof s.value === 'string'
          )
          .map((s) => ({
            label: s.label as string,
            value: s.value as string,
            isNumeric: typeof s.isNumeric === 'boolean' ? s.isNumeric : undefined,
          }))
      : [];

    const units = Array.isArray(item.units)
      ? item.units
          .filter(
            (u): u is Record<string, unknown> =>
              isRecord(u) && typeof u.name === 'string' && typeof u.location === 'string'
          )
          .map((u) => ({
            name: u.name as string,
            location: u.location as string,
            capacity: typeof u.capacity === 'string' && u.capacity.trim() ? u.capacity.trim() : undefined,
            serialNumber:
              typeof u.serialNumber === 'string' && u.serialNumber.trim()
                ? u.serialNumber.trim()
                : undefined,
          }))
      : undefined;

    result.push({
      id: asNonEmptyString(item.id, `eq-imp-${i + 1}`),
      name,
      category: asNonEmptyString(item.category, 'כללי'),
      department: asNonEmptyString(item.department, 'המחלקה הטכנית'),
      location: asNonEmptyString(item.location, 'בית החולים ברזילי'),
      serialNumber: asNonEmptyString(item.serialNumber, 'N/A'),
      catalogCode: asNonEmptyString(item.catalogCode, `EQ-${i + 1}`),
      manufacturer: asNonEmptyString(item.manufacturer, 'כללי'),
      maintenanceFrequency: freq,
      frequencyLabel: asNonEmptyString(item.frequencyLabel, freq),
      moduleId: modId,
      specs,
      iconPath: typeof item.iconPath === 'string' && item.iconPath.trim() ? item.iconPath.trim() : undefined,
      description:
        typeof item.description === 'string' && item.description.trim()
          ? item.description.trim()
          : undefined,
      maintenanceSummary:
        typeof item.maintenanceSummary === 'string' && item.maintenanceSummary.trim()
          ? item.maintenanceSummary.trim()
          : undefined,
      linkedDocId:
        typeof item.linkedDocId === 'string' && item.linkedDocId.trim()
          ? item.linkedDocId.trim()
          : undefined,
      scheduleSystem:
        typeof item.scheduleSystem === 'string' && item.scheduleSystem.trim()
          ? item.scheduleSystem.trim()
          : undefined,
      units: units && units.length > 0 ? units : undefined,
    });
  }
  return result.length > 0 || raw.length === 0 ? result : fallback;
}

function sanitizeMaintenanceRules(raw: unknown, fallback: MaintenanceRule[]): MaintenanceRule[] {
  if (!Array.isArray(raw)) return fallback;
  const result: MaintenanceRule[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!isRecord(item)) continue;
    const title = asNonEmptyString(item.title);
    if (!title) continue;
    const frequency = VALID_FREQUENCIES.includes(item.frequency as MaintenanceFrequency)
      ? (item.frequency as MaintenanceFrequency)
      : 'monthly';
    const week =
      item.weekOfMonth === 1 ||
      item.weekOfMonth === 2 ||
      item.weekOfMonth === 3 ||
      item.weekOfMonth === 4
        ? item.weekOfMonth
        : 1;
    const months = Array.isArray(item.months)
      ? Array.from(
          new Set(
            item.months.filter(
              (m): m is number => typeof m === 'number' && Number.isInteger(m) && m >= 1 && m <= 12
            )
          )
        ).sort((a, b) => a - b)
      : [1, 4, 7, 10];

    result.push({
      id: asNonEmptyString(item.id, `pm-imp-${i + 1}`),
      code: asNonEmptyString(item.code, `PM-${i + 1}`),
      title,
      system: asNonEmptyString(item.system, 'כללי'),
      department: asNonEmptyString(item.department, 'אלקטרו-מכניקה'),
      frequency,
      weekOfMonth: week,
      months: months.length > 0 ? months : [1],
      responsible: asNonEmptyString(item.responsible, 'צוות אלקטרו-מכניקה'),
      notes: typeof item.notes === 'string' && item.notes.trim() ? item.notes.trim() : undefined,
    });
  }
  return result.length > 0 || raw.length === 0 ? result : fallback;
}

function sanitizeFaults(raw: unknown, fallback: FaultItem[]): FaultItem[] {
  if (!Array.isArray(raw)) return fallback;
  const result: FaultItem[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!isRecord(item)) continue;
    const code = asNonEmptyString(item.code);
    const title = asNonEmptyString(item.title);
    if (!code || !title) continue;
    const severity = VALID_SEVERITIES.includes(item.severity as FaultItem['severity'])
      ? (item.severity as FaultItem['severity'])
      : 'medium';
    const onCall = isRecord(item.onCallDuty) ? item.onCallDuty : {};
    const team = isRecord(item.electroMechTeam) ? item.electroMechTeam : {};

    result.push({
      id: asNonEmptyString(item.id, `flt-imp-${i + 1}`),
      code,
      system: asNonEmptyString(item.system, 'כללי'),
      equipmentRef: asNonEmptyString(item.equipmentRef, 'ציוד מחלקתי'),
      title,
      symptom: asNonEmptyString(item.symptom, 'לא צוין תסמין'),
      severity,
      onCallDuty: {
        safeActions: asStringArray(onCall.safeActions, ['בצע בידוד בטוח ודווח לצוות אלקטרו-מכניקה.']),
        cautions: asStringArray(onCall.cautions, ['אין לבצע מעקף הגנות.']),
      },
      electroMechTeam: {
        diagnostics: asStringArray(team.diagnostics, ['בדיקה חשמלית ומכנית לפי מפרט יצרן.']),
        repairSteps: asStringArray(team.repairSteps, ['תיקון ובדיקת תפקוד מלאה.']),
        partsRequired: Array.isArray(team.partsRequired)
          ? team.partsRequired.filter(
              (p): p is string => typeof p === 'string' && p.trim().length > 0
            )
          : undefined,
      },
    });
  }
  return result.length > 0 || raw.length === 0 ? result : fallback;
}

function sanitizeContacts(raw: unknown, fallback: ContactItem[]): ContactItem[] {
  if (!Array.isArray(raw)) return fallback;
  const result: ContactItem[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!isRecord(item)) continue;
    const name = asNonEmptyString(item.name);
    const phone = asNonEmptyString(item.phone);
    if (!name || !phone) continue;

    result.push({
      id: asNonEmptyString(item.id, `cnt-imp-${i + 1}`),
      name,
      company: asNonEmptyString(item.company, 'ספק חיצוני'),
      role: asNonEmptyString(item.role, 'שירות טכני'),
      category: asNonEmptyString(item.category, 'ספקים'),
      phone,
      whatsapp:
        typeof item.whatsapp === 'string' && item.whatsapp.trim()
          ? item.whatsapp.replace(/[^0-9]/g, '')
          : undefined,
      sla: asNonEmptyString(item.sla, 'לפי הסכם שירות'),
      availability: asNonEmptyString(item.availability, 'א–ה'),
      equipmentCovered: asNonEmptyString(item.equipmentCovered, 'ציוד אלקטרו-מכני'),
    });
  }
  return result.length > 0 || raw.length === 0 ? result : fallback;
}

function sanitizeHomeModules(raw: unknown, fallback: HomeModuleConfig[]): HomeModuleConfig[] {
  if (!Array.isArray(raw)) return fallback;
  const result: HomeModuleConfig[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i];
    if (!isRecord(item)) continue;
    const title = asNonEmptyString(item.title);
    if (!title) continue;
    const targetSection = VALID_SECTIONS.includes(item.targetSection as NavSectionId)
      ? (item.targetSection as NavSectionId)
      : undefined;
    const interactiveModuleId = VALID_MODULE_IDS.includes(
      item.interactiveModuleId as InteractiveModuleId
    )
      ? (item.interactiveModuleId as InteractiveModuleId)
      : undefined;

    result.push({
      id: asNonEmptyString(item.id, `hm-imp-${i + 1}`),
      title,
      description: asNonEmptyString(item.description, ''),
      targetSection,
      interactiveModuleId,
      visible: typeof item.visible === 'boolean' ? item.visible : true,
      custom: typeof item.custom === 'boolean' ? item.custom : undefined,
      code: typeof item.code === 'string' && item.code.trim() ? item.code.trim() : undefined,
    });
  }
  return result.length > 0 || raw.length === 0 ? result : fallback;
}

function sanitizeCompletedOccurrences(raw: unknown): Record<string, string> {
  if (!isRecord(raw)) return {};
  const result: Record<string, string> = {};
  for (const [key, val] of Object.entries(raw)) {
    if (key.trim() && typeof val === 'string' && val.trim()) {
      result[key.trim()] = val.trim();
    }
  }
  return result;
}

export function serializeBackupForExport(state: ElectroHubPersistedState): string {
  const { pin: _omittedPin, ...safeExport } = state;
  return JSON.stringify(safeExport, null, 2);
}

export function parseImportedBackup(
  rawJson: string,
  _fallbackPin?: string
): { ok: true; state: ElectroHubPersistedState } | { ok: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!isRecord(parsed)) {
      return { ok: false, error: 'מבנה קובץ JSON אינו תקין.' };
    }
    const defaults = createDefaultState();
    const appearance = sanitizeAppearance(parsed.appearance, defaults.appearance);
    const dataObj = isRecord(parsed.data) ? parsed.data : {};

    const equipment = sanitizeEquipment(dataObj.equipment, defaults.data.equipment);
    const maintenanceRules = sanitizeMaintenanceRules(
      dataObj.maintenanceRules,
      defaults.data.maintenanceRules
    );
    const faults = sanitizeFaults(dataObj.faults, defaults.data.faults);
    const contacts = sanitizeContacts(dataObj.contacts, defaults.data.contacts);
    const homeModules = sanitizeHomeModules(dataObj.homeModules, defaults.data.homeModules);
    const completedOccurrences = sanitizeCompletedOccurrences(dataObj.completedOccurrences);

    const pin = FIXED_PIN;

    return {
      ok: true,
      state: {
        version: APP_VERSION,
        pin,
        appearance,
        data: {
          equipment,
          maintenanceRules,
          faults,
          contacts,
          homeModules,
          completedOccurrences,
        },
      },
    };
  } catch {
    return { ok: false, error: 'לא ניתן לפענח את קובץ הגיבוי (JSON לא תקין).' };
  }
}

export function loadPersistedState(): ElectroHubPersistedState {
  const defaults = createDefaultState();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const res = parseImportedBackup(raw);
      return res.ok ? res.state : defaults;
    }
    // Migrate appearance, PIN, and custom user state from previous versions
    // while loading the real hospital schedule & vendor contacts from defaults.
    for (const prevKey of MIGRATE_FROM_KEYS) {
      const prevRaw = window.localStorage.getItem(prevKey);
      if (!prevRaw) continue;
      const prev = parseImportedBackup(prevRaw);
      if (prev.ok) {
        return {
          ...defaults,
          pin: prev.state.pin,
          appearance:
            prevKey === 'electrohub_v2_0_1_state'
              ? defaults.appearance
              : prev.state.appearance,
          data: {
            ...prev.state.data,
            equipment: defaults.data.equipment,
            maintenanceRules: defaults.data.maintenanceRules,
            faults: defaults.data.faults,
            contacts: defaults.data.contacts,
          },
        };
      }
    }
    return defaults;
  } catch {
    return defaults;
  }
}

export function savePersistedState(state: ElectroHubPersistedState): void {
  if (typeof window === 'undefined') return;
  if (state.version !== APP_VERSION) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues safely
  }
}

export function applyAppearanceToDocument(appearance: AppearanceSettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-theme', appearance.theme);
  root.setAttribute('data-animations', appearance.animationsEnabled ? 'on' : 'off');
  if (appearance.theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }

  const bg =
    appearance.theme === 'dark'
      ? DARK_BG_PRESETS[appearance.darkBgPreset]
      : LIGHT_BG_PRESETS[appearance.lightBgPreset];

  const radiusMap = {
    square: { card: '6px', control: '4px' },
    balanced: { card: '16px', control: '12px' },
    rounded: { card: '24px', control: '16px' },
  };
  const fontSizeMap = {
    sm: '15px',
    md: '16.5px',
    lg: '18px',
  };

  const accentHex = isValidHexColor(appearance.accentColor)
    ? appearance.accentColor.trim()
    : '#ff5a00';
  const accentLightHex = isValidHexColor(appearance.accentLight)
    ? appearance.accentLight.trim()
    : deriveAccentLight(accentHex);

  root.style.setProperty('--bg-primary', bg.primary);
  root.style.setProperty('--bg-secondary', bg.secondary);
  root.style.setProperty('--bg-glass', bg.glass);
  root.style.setProperty('--bg-glass-strong', bg.glassStrong);
  root.style.setProperty('--accent', accentHex);
  root.style.setProperty('--accent-light', accentLightHex);
  root.style.setProperty('--accent-rgb', hexToRgbString(accentHex));

  const freqColors = appearance.frequencyColors ?? DEFAULT_FREQUENCY_COLORS;
  (['monthly', 'quarterly', 'annual', 'external'] as MaintenanceFrequency[]).forEach((freq) => {
    const hex = isValidHexColor(freqColors[freq])
      ? freqColors[freq].trim()
      : DEFAULT_FREQUENCY_COLORS[freq];
    root.style.setProperty(`--freq-${freq}`, hex);
    root.style.setProperty(`--freq-${freq}-rgb`, hexToRgbString(hex));
  });
  root.style.setProperty('--font-sans', `'${appearance.primaryFont}', system-ui, sans-serif`);
  root.style.setProperty('--font-mono', `'${appearance.monoFont}', monospace`);
  root.style.setProperty('--base-font-size', fontSizeMap[appearance.fontSize]);
  root.style.setProperty('--radius-card', radiusMap[appearance.radiusPreset].card);
  root.style.setProperty('--radius-control', radiusMap[appearance.radiusPreset].control);
  root.style.setProperty('--border-width', `${appearance.borderWidth}px`);
  root.style.setProperty('--glass-blur', `${appearance.glassBlur}px`);
  root.style.setProperty('--glow-strength', String(appearance.glowStrength));
}
