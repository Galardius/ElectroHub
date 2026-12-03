import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { FREQUENCY_META } from '../../data/maintenance';
import {
  ContactItem,
  ElectroHubDataStore,
  ElectroHubPersistedState,
  EquipmentItem,
  FaultItem,
  MaintenanceFrequency,
  MaintenanceRule,
} from '../../types/electrohub';
import { Button, FilterChipBar, IconButton, SelectInput, TextInput } from '../ui';

interface DataEditorTabProps {
  data: ElectroHubDataStore;
  onUpdateState: (updater: (prev: ElectroHubPersistedState) => ElectroHubPersistedState) => void;
  onNotify: (msg: string) => void;
  onRequestConfirm: (label: string, onConfirm: () => void) => void;
}

type DataSubTab = 'schedule' | 'equipment' | 'faults' | 'contacts';

export function DataEditorTab({
  data,
  onUpdateState,
  onNotify,
  onRequestConfirm,
}: DataEditorTabProps) {
  const [dataSubTab, setDataSubTab] = useState<DataSubTab>('schedule');

  // Schedule form
  const [newRuleTitle, setNewRuleTitle] = useState('');
  const [newRuleSystem, setNewRuleSystem] = useState('');
  const [newRuleFreq, setNewRuleFreq] = useState<MaintenanceFrequency>('monthly');
  const [newRuleWeek, setNewRuleWeek] = useState<1 | 2 | 3 | 4>(1);

  // Contact form
  const [newContactName, setNewContactName] = useState('');
  const [newContactCompany, setNewContactCompany] = useState('');
  const [newContactPhone, setNewContactPhone] = useState('');

  // Equipment form
  const [newEqName, setNewEqName] = useState('');
  const [newEqDept, setNewEqDept] = useState('');
  const [newEqSerial, setNewEqSerial] = useState('');

  // Fault form
  const [newFaultCode, setNewFaultCode] = useState('');
  const [newFaultTitle, setNewFaultTitle] = useState('');
  const [newFaultSystem, setNewFaultSystem] = useState('');

  const updateRuleTitle = (id: string, title: string) => {
    onUpdateState((prev) => ({
      ...prev,
      data: {
        ...prev.data,
        maintenanceRules: prev.data.maintenanceRules.map((r) =>
          r.id === id ? { ...r, title } : r
        ),
      },
    }));
  };

  const addScheduleRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleTitle.trim() || !newRuleSystem.trim()) return;
    const monthsByFreq: Record<MaintenanceFrequency, number[]> = {
      monthly: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      quarterly: [1, 4, 7, 10],
      annual: [1],
      external: [3, 9],
    };
    const rule: MaintenanceRule = {
      id: `pm-usr-${Date.now()}`,
      code: `PM-U${data.maintenanceRules.length + 1}`,
      title: newRuleTitle.trim(),
      system: newRuleSystem.trim(),
      department: 'אלקטרו-מכניקה',
      frequency: newRuleFreq,
      weekOfMonth: newRuleWeek,
      months: monthsByFreq[newRuleFreq],
      responsible: newRuleFreq === 'external' ? 'שירות חיצוני' : 'צוות אלקטרו-מכניקה',
    };
    onUpdateState((prev) => ({
      ...prev,
      data: { ...prev.data, maintenanceRules: [...prev.data.maintenanceRules, rule] },
    }));
    setNewRuleTitle('');
    setNewRuleSystem('');
    onNotify('טיפול חדש נוסף ללוח המחזורי.');
  };

  const deleteScheduleRule = (id: string, code: string) => {
    onRequestConfirm(`למחוק את הטיפול ${code}?`, () => {
      onUpdateState((prev) => ({
        ...prev,
        data: {
          ...prev.data,
          maintenanceRules: prev.data.maintenanceRules.filter((r) => r.id !== id),
        },
      }));
      onNotify(`הטיפול ${code} נמחק.`);
    });
  };

  const addEquipment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEqName.trim() || !newEqSerial.trim()) return;
    const eq: EquipmentItem = {
      id: `eq-usr-${Date.now()}`,
      name: newEqName.trim(),
      category: 'ציוד נוסף',
      department: newEqDept.trim() || 'המחלקה הטכנית',
      location: 'בית החולים ברזילי',
      serialNumber: newEqSerial.trim(),
      catalogCode: `EQ-U${data.equipment.length + 1}`,
      manufacturer: 'כללי',
      maintenanceFrequency: 'quarterly',
      frequencyLabel: 'רבעוני',
      moduleId: 'autoclave',
      specs: [{ label: 'סטטוס תיעוד', value: 'פעיל' }],
    };
    onUpdateState((prev) => ({
      ...prev,
      data: { ...prev.data, equipment: [...prev.data.equipment, eq] },
    }));
    setNewEqName('');
    setNewEqDept('');
    setNewEqSerial('');
    onNotify('ציוד חדש נוסף למאגר.');
  };

  const addFault = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFaultCode.trim() || !newFaultTitle.trim()) return;
    const flt: FaultItem = {
      id: `flt-usr-${Date.now()}`,
      code: newFaultCode.trim().toUpperCase(),
      system: newFaultSystem.trim() || 'כללי',
      equipmentRef: 'ציוד מחלקתי',
      title: newFaultTitle.trim(),
      symptom: 'תקלה שנוספה בעריכה ידנית',
      severity: 'medium',
      onCallDuty: {
        safeActions: ['בצע בידוד בטוח ודווח לצוות אלקטרו-מכניקה.'],
        cautions: ['אין לבצע מעקף הגנות.'],
      },
      electroMechTeam: {
        diagnostics: ['בדיקה חשמלית ומכנית לפי מפרט יצרן.'],
        repairSteps: ['תיקון ובדיקת תפקוד מלאה.'],
      },
    };
    onUpdateState((prev) => ({
      ...prev,
      data: { ...prev.data, faults: [flt, ...prev.data.faults] },
    }));
    setNewFaultCode('');
    setNewFaultTitle('');
    setNewFaultSystem('');
    onNotify('תקלה חדשה נוספה לספר התקלות.');
  };

  const addContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContactName.trim() || !newContactPhone.trim()) return;
    const cnt: ContactItem = {
      id: `cnt-usr-${Date.now()}`,
      name: newContactName.trim(),
      company: newContactCompany.trim() || 'ספק חיצוני',
      role: 'שירות טכני',
      category: 'ספקים',
      phone: newContactPhone.trim(),
      sla: 'לפי הסכם שירות',
      availability: 'א–ה',
      equipmentCovered: 'ציוד אלקטרו-מכני',
    };
    onUpdateState((prev) => ({
      ...prev,
      data: { ...prev.data, contacts: [...prev.data.contacts, cnt] },
    }));
    setNewContactName('');
    setNewContactCompany('');
    setNewContactPhone('');
    onNotify('איש קשר נוסף לרשימה.');
  };

  return (
    <div className="space-y-4">
      <FilterChipBar
        options={[
          { id: 'schedule', label: 'לוח טיפולים' },
          { id: 'equipment', label: 'ציוד' },
          { id: 'faults', label: 'תקלות' },
          { id: 'contacts', label: 'אנשי קשר' },
        ]}
        activeId={dataSubTab}
        onChange={(id) => setDataSubTab(id as DataSubTab)}
      />

      {dataSubTab === 'schedule' && (
        <div className="space-y-4">
          <form onSubmit={addScheduleRule} className="space-y-2.5 border-b border-theme pb-4">
            <h3 className="text-xs font-bold txt-primary">הוספת טיפול מחזורי חדש</h3>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <TextInput
                compact
                type="text"
                required
                value={newRuleTitle}
                onChange={(e) => setNewRuleTitle(e.target.value)}
                placeholder="תיאור הטיפול"
              />
              <TextInput
                compact
                type="text"
                required
                value={newRuleSystem}
                onChange={(e) => setNewRuleSystem(e.target.value)}
                placeholder="שם מערכת"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <SelectInput
                compact
                value={newRuleFreq}
                onChange={(e) => setNewRuleFreq(e.target.value as MaintenanceFrequency)}
                className="w-auto"
              >
                <option value="monthly">חודשי</option>
                <option value="quarterly">רבעוני</option>
                <option value="annual">שנתי</option>
                <option value="external">שירות חיצוני</option>
              </SelectInput>
              <SelectInput
                compact
                value={newRuleWeek}
                onChange={(e) => setNewRuleWeek(Number(e.target.value) as 1 | 2 | 3 | 4)}
                className="w-auto"
              >
                <option value={1}>שבוע 1</option>
                <option value={2}>שבוע 2</option>
                <option value={3}>שבוע 3</option>
                <option value={4}>שבוע 4</option>
              </SelectInput>
              <Button variant="primary" type="submit" className="h-9">
                הוסף ללוח
              </Button>
            </div>
          </form>

          <div className="space-y-2">
            {data.maintenanceRules.map((rule) => (
              <div
                key={rule.id}
                className="control-radius flex items-center gap-2 border border-theme bg-inner p-2.5"
              >
                <span className="mono-num shrink-0 text-[11px] font-bold txt-accent">
                  {rule.code}
                </span>
                <input
                  type="text"
                  value={rule.title}
                  aria-label={`עריכת כותרת ${rule.code}`}
                  onChange={(e) => updateRuleTitle(rule.id, e.target.value)}
                  className="min-w-0 flex-1 bg-transparent text-xs txt-primary focus:outline-none"
                />
                <span className="shrink-0 text-[11px] txt-muted">
                  {FREQUENCY_META[rule.frequency].shortLabel}
                </span>
                <IconButton
                  size="sm"
                  variant="danger"
                  onClick={() => deleteScheduleRule(rule.id, rule.code)}
                  aria-label={`מחק טיפול ${rule.code}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </IconButton>
              </div>
            ))}
          </div>
        </div>
      )}

      {dataSubTab === 'equipment' && (
        <div className="space-y-4">
          <form
            onSubmit={addEquipment}
            className="grid grid-cols-1 gap-2 border-b border-theme pb-4 sm:grid-cols-2"
          >
            <TextInput
              compact
              type="text"
              required
              value={newEqName}
              onChange={(e) => setNewEqName(e.target.value)}
              placeholder="שם מכשיר / מערכת"
            />
            <TextInput
              compact
              type="text"
              value={newEqDept}
              onChange={(e) => setNewEqDept(e.target.value)}
              placeholder="מחלקה"
            />
            <TextInput
              compact
              type="text"
              required
              value={newEqSerial}
              onChange={(e) => setNewEqSerial(e.target.value)}
              placeholder="מספר סידורי (לדוגמה SN-1042)"
              className="mono-num"
            />
            <Button variant="primary" type="submit" className="h-9">
              הוסף ציוד
            </Button>
          </form>

          <div className="space-y-2">
            {data.equipment.map((eq) => (
              <div
                key={eq.id}
                className="control-radius flex items-center justify-between gap-2 border border-theme bg-inner px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="mono-num font-bold txt-accent">{eq.catalogCode}</span>{' '}
                  <span className="font-bold txt-primary">{eq.name}</span>
                </div>
                <IconButton
                  size="sm"
                  variant="danger"
                  onClick={() =>
                    onRequestConfirm(`למחוק את הציוד "${eq.name}"?`, () => {
                      onUpdateState((prev) => ({
                        ...prev,
                        data: {
                          ...prev.data,
                          equipment: prev.data.equipment.filter((x) => x.id !== eq.id),
                        },
                      }));
                      onNotify('הציוד הוסר.');
                    })
                  }
                  aria-label={`מחק ציוד ${eq.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </IconButton>
              </div>
            ))}
          </div>
        </div>
      )}

      {dataSubTab === 'faults' && (
        <div className="space-y-4">
          <form
            onSubmit={addFault}
            className="grid grid-cols-1 gap-2 border-b border-theme pb-4 sm:grid-cols-2"
          >
            <TextInput
              compact
              type="text"
              required
              value={newFaultCode}
              onChange={(e) => setNewFaultCode(e.target.value)}
              placeholder="קוד תקלה (כגון E-501)"
              className="mono-num"
            />
            <TextInput
              compact
              type="text"
              value={newFaultSystem}
              onChange={(e) => setNewFaultSystem(e.target.value)}
              placeholder="מערכת"
            />
            <TextInput
              compact
              type="text"
              required
              value={newFaultTitle}
              onChange={(e) => setNewFaultTitle(e.target.value)}
              placeholder="כותרת תקלה"
            />
            <Button variant="primary" type="submit" className="h-9">
              הוסף תקלה
            </Button>
          </form>

          <div className="space-y-2">
            {data.faults.map((f) => (
              <div
                key={f.id}
                className="control-radius flex items-center justify-between gap-2 border border-theme bg-inner px-3 py-2 text-xs"
              >
                <div className="min-w-0 truncate">
                  <span className="mono-num font-bold txt-accent">{f.code}</span>{' '}
                  <span className="font-bold txt-primary">{f.title}</span>
                </div>
                <IconButton
                  size="sm"
                  variant="danger"
                  onClick={() =>
                    onRequestConfirm(`למחוק את תקלה ${f.code}?`, () => {
                      onUpdateState((prev) => ({
                        ...prev,
                        data: {
                          ...prev.data,
                          faults: prev.data.faults.filter((x) => x.id !== f.id),
                        },
                      }));
                      onNotify(`תקלה ${f.code} הוסרה.`);
                    })
                  }
                  aria-label={`מחק תקלה ${f.code}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </IconButton>
              </div>
            ))}
          </div>
        </div>
      )}

      {dataSubTab === 'contacts' && (
        <div className="space-y-4">
          <form
            onSubmit={addContact}
            className="grid grid-cols-1 gap-2 border-b border-theme pb-4 sm:grid-cols-2"
          >
            <TextInput
              compact
              type="text"
              required
              value={newContactName}
              onChange={(e) => setNewContactName(e.target.value)}
              placeholder="שם איש קשר / מוקד"
            />
            <TextInput
              compact
              type="text"
              value={newContactCompany}
              onChange={(e) => setNewContactCompany(e.target.value)}
              placeholder="חברה / ספק"
            />
            <TextInput
              compact
              type="text"
              required
              value={newContactPhone}
              onChange={(e) => setNewContactPhone(e.target.value)}
              placeholder="מספר טלפון"
              className="mono-num"
            />
            <Button variant="primary" type="submit" className="h-9">
              הוסף איש קשר
            </Button>
          </form>

          <div className="space-y-2">
            {data.contacts.map((c) => (
              <div
                key={c.id}
                className="control-radius flex items-center justify-between gap-2 border border-theme bg-inner px-3 py-2 text-xs"
              >
                <div className="min-w-0 truncate">
                  <span className="font-bold txt-primary">{c.name}</span> ·{' '}
                  <span className="mono-num txt-secondary">{c.phone}</span>
                </div>
                <IconButton
                  size="sm"
                  variant="danger"
                  onClick={() =>
                    onRequestConfirm(`למחוק את איש הקשר "${c.name}"?`, () => {
                      onUpdateState((prev) => ({
                        ...prev,
                        data: {
                          ...prev.data,
                          contacts: prev.data.contacts.filter((x) => x.id !== c.id),
                        },
                      }));
                      onNotify('איש הקשר הוסר.');
                    })
                  }
                  aria-label={`מחק איש קשר ${c.name}`}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </IconButton>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
