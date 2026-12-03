import {
  DocumentTemplate,
  ElectroHubDataStore,
  InteractiveModuleId,
  NavSectionId,
} from '../types/electrohub';

export interface SearchResultItem {
  id: string;
  type: 'section' | 'equipment' | 'fault' | 'schedule' | 'contact' | 'document';
  typeLabel: string;
  title: string;
  subtitle: string;
  code?: string;
  targetSection: NavSectionId;
  itemId?: string;
  interactiveModuleId?: InteractiveModuleId;
}

const SECTION_INDEX: {
  id: NavSectionId;
  title: string;
  keywords: string;
}[] = [
  { id: 'home', title: 'מסך הבית', keywords: 'ראשי מבט על מודולים' },
  { id: 'schedule', title: 'לוח טיפולים', keywords: 'טיפולים חודשי רבעוני שנתי שירות חיצוני אחזקה' },
  { id: 'faults', title: 'תקלות ופתרונות', keywords: 'תקלה אבחון תורן ערב לילה קוד' },
  { id: 'equipment', title: 'ציוד ומערכות', keywords: 'מכשירים אוטוקלאב משאבות מילה אולטרסוניק מעליות מטבח' },
  { id: 'contacts', title: 'אנשי קשר', keywords: 'ספקים טוטנאור מילה דיוק טלפון וואטסאפ' },
  { id: 'documents', title: 'מסמכים', keywords: 'הדפסה טפסים קלסר A4' },
];

export function searchSite(
  query: string,
  data: ElectroHubDataStore,
  documents: DocumentTemplate[]
): SearchResultItem[] {
  const q = query.trim().toLowerCase();
  const results: SearchResultItem[] = [];

  if (!q) {
    return SECTION_INDEX.map((sec) => ({
      id: `sec-${sec.id}`,
      type: 'section',
      typeLabel: 'ניווט',
      title: sec.title,
      subtitle: 'מעבר ישיר למסך',
      targetSection: sec.id,
    }));
  }

  for (const sec of SECTION_INDEX) {
    if (
      sec.title.toLowerCase().includes(q) ||
      sec.keywords.toLowerCase().includes(q)
    ) {
      results.push({
        id: `sec-${sec.id}`,
        type: 'section',
        typeLabel: 'מסך',
        title: sec.title,
        subtitle: 'ניווט ישיר',
        targetSection: sec.id,
      });
    }
  }

  for (const flt of data.faults) {
    const haystack = [
      flt.code,
      flt.title,
      flt.system,
      flt.symptom,
      flt.equipmentRef,
      ...flt.onCallDuty.safeActions,
      ...flt.electroMechTeam.diagnostics,
    ]
      .join(' ')
      .toLowerCase();

    if (haystack.includes(q)) {
      results.push({
        id: `flt-${flt.id}`,
        type: 'fault',
        typeLabel: 'תקלה',
        title: flt.title,
        subtitle: `${flt.system} · ${flt.equipmentRef}`,
        code: flt.code,
        targetSection: 'faults',
        itemId: flt.id,
      });
    }
  }

  for (const eq of data.equipment) {
    const unitHaystack = (eq.units ?? [])
      .map((u) => `${u.name} ${u.location} ${u.serialNumber ?? ''}`)
      .join(' ');
    const haystack = [
      eq.name,
      eq.catalogCode,
      eq.serialNumber,
      eq.department,
      eq.location,
      eq.manufacturer,
      eq.category,
      eq.description ?? '',
      unitHaystack,
    ]
      .join(' ')
      .toLowerCase();

    if (haystack.includes(q)) {
      results.push({
        id: `eq-${eq.id}`,
        type: 'equipment',
        typeLabel: 'ציוד',
        title: eq.name,
        subtitle: `${eq.department} · ${eq.location}`,
        code: eq.catalogCode,
        targetSection: 'equipment',
        itemId: eq.id,
        interactiveModuleId: eq.moduleId,
      });
    }
  }

  for (const rule of data.maintenanceRules) {
    const haystack = [
      rule.code,
      rule.title,
      rule.system,
      rule.department,
      rule.responsible,
    ]
      .join(' ')
      .toLowerCase();

    if (haystack.includes(q)) {
      results.push({
        id: `pm-${rule.id}`,
        type: 'schedule',
        typeLabel: 'טיפול',
        title: rule.title,
        subtitle: `${rule.system} · ${rule.responsible}`,
        code: rule.code,
        targetSection: 'schedule',
        itemId: rule.id,
      });
    }
  }

  for (const cnt of data.contacts) {
    const haystack = [
      cnt.name,
      cnt.company,
      cnt.role,
      cnt.category,
      cnt.phone,
      cnt.equipmentCovered,
    ]
      .join(' ')
      .toLowerCase();

    if (haystack.includes(q)) {
      results.push({
        id: `cnt-${cnt.id}`,
        type: 'contact',
        typeLabel: 'איש קשר',
        title: cnt.name,
        subtitle: `${cnt.company} · ${cnt.phone}`,
        code: cnt.phone,
        targetSection: 'contacts',
        itemId: cnt.id,
      });
    }
  }

  for (const doc of documents) {
    const haystack = [doc.code, doc.title, doc.shortTitle, doc.category, doc.targetUse]
      .join(' ')
      .toLowerCase();

    if (haystack.includes(q)) {
      results.push({
        id: `doc-${doc.id}`,
        type: 'document',
        typeLabel: 'מסמך',
        title: doc.title,
        subtitle: doc.targetUse,
        code: doc.code,
        targetSection: 'documents',
        itemId: doc.id,
      });
    }
  }

  return results.slice(0, 18);
}
