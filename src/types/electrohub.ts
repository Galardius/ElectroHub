export type NavSectionId =
  | 'home'
  | 'schedule'
  | 'faults'
  | 'equipment'
  | 'contacts'
  | 'documents';

export type ThemeMode = 'dark' | 'light';

export type MaintenanceFrequency = 'monthly' | 'quarterly' | 'annual' | 'external';

export type InteractiveModuleId =
  | 'autoclave'
  | 'hot-water-pumps'
  | 'miele'
  | 'ultrasonic'
  | 'elevators'
  | 'kitchen';

export interface EquipmentSpec {
  label: string;
  value: string;
  isNumeric?: boolean;
}

export interface EquipmentUnitRecord {
  name: string;
  location: string;
  capacity?: string;
  serialNumber?: string;
}

export interface EquipmentItem {
  id: string;
  name: string;
  category: string;
  department: string;
  location: string;
  serialNumber: string;
  catalogCode: string;
  manufacturer: string;
  maintenanceFrequency: MaintenanceFrequency;
  frequencyLabel: string;
  moduleId: InteractiveModuleId;
  specs: EquipmentSpec[];
  iconPath?: string;
  description?: string;
  maintenanceSummary?: string;
  linkedDocId?: string;
  scheduleSystem?: string;
  units?: EquipmentUnitRecord[];
}

export interface MaintenanceRule {
  id: string;
  code: string;
  title: string;
  system: string;
  department: string;
  frequency: MaintenanceFrequency;
  /** 1..4 week of month */
  weekOfMonth: 1 | 2 | 3 | 4;
  /** Months 1..12 where this rule recurs (monthly: 1..12, quarterly: [1,4,7,10] etc., annual: [month]) */
  months: number[];
  responsible: string;
  notes?: string;
}

export interface ScheduleOccurrence {
  occurrenceKey: string;
  ruleId: string;
  code: string;
  title: string;
  system: string;
  department: string;
  frequency: MaintenanceFrequency;
  year: number;
  quarter: 1 | 2 | 3 | 4;
  month: number;
  weekOfMonth: 1 | 2 | 3 | 4;
  responsible: string;
  notes?: string;
}

export interface FaultItem {
  id: string;
  code: string;
  system: string;
  equipmentRef: string;
  title: string;
  symptom: string;
  severity: 'high' | 'medium' | 'low';
  onCallDuty: {
    safeActions: string[];
    cautions: string[];
  };
  electroMechTeam: {
    diagnostics: string[];
    repairSteps: string[];
    partsRequired?: string[];
  };
}

export interface ContactItem {
  id: string;
  name: string;
  company: string;
  role: string;
  category: string;
  phone: string;
  whatsapp?: string;
  sla: string;
  availability: string;
  equipmentCovered: string;
}

export type FormIconId =
  | 'autoclave'
  | 'miele'
  | 'lamber'
  | 'terminals'
  | 'compressors'
  | 'pumps'
  | 'kitchen'
  | 'beds'
  | 'lifts'
  | 'schedule';

export type FormCellKind = 'checkbox' | 'date' | 'text' | 'dual-count';

export interface InspectionColumn {
  key: string;
  label: string;
  kind?: FormCellKind;
  widthClass?: string;
}

export interface InspectionRow {
  id: string;
  code?: string;
  location: string;
  editableLocation?: boolean;
}

export interface KitchenSection {
  title: string;
  checks: string[];
}

export interface InspectionSubForm {
  id: string;
  frequencyLabel: string;
  bannerNote?: string;
  codeHeader?: string;
  locationHeader: string;
  columns: InspectionColumn[];
  rows?: InspectionRow[];
  kitchenSections?: KitchenSection[];
  density?: 'normal' | 'compact' | 'tight';
}

export interface GuideStep {
  number: number;
  text: string;
  highlight?: string;
}

export interface DocumentTemplate {
  id: string;
  code: string;
  title: string;
  shortTitle: string;
  category: string;
  targetUse: string;
  iconId: FormIconId;
  type: 'inspection-form' | 'guide' | 'annual-schedule';
  subForms?: InspectionSubForm[];
  guideSubtitle?: string;
  guideSteps?: GuideStep[];
  guideNote?: string;
}

export interface HomeModuleConfig {
  id: string;
  title: string;
  description: string;
  targetSection?: NavSectionId;
  interactiveModuleId?: InteractiveModuleId;
  visible: boolean;
  custom?: boolean;
  code?: string;
}

export type RadiusPreset = 'square' | 'balanced' | 'rounded';
export type FontSizePreset = 'sm' | 'md' | 'lg';
export type PrimaryFontOption = 'Heebo' | 'Assistant' | 'Rubik';
export type MonoFontOption = 'JetBrains Mono' | 'Space Mono' | 'Fira Code';

export interface AppearanceSettings {
  theme: ThemeMode;
  accentColor: string;
  accentLight: string;
  frequencyColors: Record<MaintenanceFrequency, string>;
  darkBgPreset: 'obsidian' | 'slate' | 'carbon' | 'midnight' | 'graphite' | 'oled';
  lightBgPreset: 'architectural' | 'cool' | 'paper' | 'ivory' | 'ice' | 'mint';
  primaryFont: PrimaryFontOption;
  monoFont: MonoFontOption;
  fontSize: FontSizePreset;
  radiusPreset: RadiusPreset;
  borderWidth: 1 | 1.5 | 2;
  glassBlur: number;
  glowStrength: number;
  animationsEnabled: boolean;
}

export interface ElectroHubDataStore {
  equipment: EquipmentItem[];
  maintenanceRules: MaintenanceRule[];
  faults: FaultItem[];
  contacts: ContactItem[];
  homeModules: HomeModuleConfig[];
  /** Maps ScheduleOccurrence.occurrenceKey -> ISO timestamp when marked completed */
  completedOccurrences: Record<string, string>;
}

export interface ElectroHubPersistedState {
  version: string;
  pin: string;
  appearance: AppearanceSettings;
  data: ElectroHubDataStore;
}
