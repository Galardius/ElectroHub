import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import {
  ElectroHubPersistedState,
  HomeModuleConfig,
  NavSectionId,
} from '../../types/electrohub';
import { Button, IconButton, SelectInput, TextInput } from '../ui';

interface ModulesTabProps {
  modules: HomeModuleConfig[];
  onUpdateState: (updater: (prev: ElectroHubPersistedState) => ElectroHubPersistedState) => void;
  onNotify: (msg: string) => void;
  onRequestConfirm: (label: string, onConfirm: () => void) => void;
}

export function ModulesTab({
  modules,
  onUpdateState,
  onNotify,
  onRequestConfirm,
}: ModulesTabProps) {
  const [newModTitle, setNewModTitle] = useState('');
  const [newModDesc, setNewModDesc] = useState('');
  const [newModTarget, setNewModTarget] = useState<NavSectionId>('equipment');

  const toggleModuleVisible = (id: string) => {
    onUpdateState((prev) => ({
      ...prev,
      data: {
        ...prev.data,
        homeModules: prev.data.homeModules.map((m) =>
          m.id === id ? { ...m, visible: !m.visible } : m
        ),
      },
    }));
  };

  const moveModule = (index: number, delta: -1 | 1) => {
    onUpdateState((prev) => {
      const list = [...prev.data.homeModules];
      const nextIdx = index + delta;
      if (nextIdx < 0 || nextIdx >= list.length) return prev;
      [list[index], list[nextIdx]] = [list[nextIdx], list[index]];
      return { ...prev, data: { ...prev.data, homeModules: list } };
    });
  };

  const addCustomModule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModTitle.trim()) return;
    const item: HomeModuleConfig = {
      id: `hm-custom-${Date.now()}`,
      code: `USR-${modules.length + 1}`,
      title: newModTitle.trim(),
      description: newModDesc.trim() || 'מודול מותאם אישית',
      targetSection: newModTarget,
      visible: true,
      custom: true,
    };
    onUpdateState((prev) => ({
      ...prev,
      data: { ...prev.data, homeModules: [...prev.data.homeModules, item] },
    }));
    setNewModTitle('');
    setNewModDesc('');
    onNotify('מודול מותאם נוסף למסך הבית.');
  };

  const removeCustomModule = (id: string, title: string) => {
    onRequestConfirm(`למחוק את המודול "${title}"?`, () => {
      onUpdateState((prev) => ({
        ...prev,
        data: {
          ...prev.data,
          homeModules: prev.data.homeModules.filter((m) => m.id !== id),
        },
      }));
      onNotify('המודול הוסר.');
    });
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <h3 className="text-sm font-bold txt-primary">סידור והצגת מודולים במסך הבית</h3>
        <div className="space-y-2">
          {modules.map((mod, idx) => (
            <div
              key={mod.id}
              className="control-radius flex items-center justify-between gap-2 border border-theme bg-inner px-3 py-2.5"
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-bold txt-primary">{mod.title}</div>
                <div className="truncate text-xs txt-muted">{mod.description}</div>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <IconButton
                  onClick={() => moveModule(idx, -1)}
                  aria-label={`הזז ${mod.title} למעלה`}
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </IconButton>
                <IconButton
                  onClick={() => moveModule(idx, 1)}
                  aria-label={`הזז ${mod.title} למטה`}
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </IconButton>
                <IconButton
                  onClick={() => toggleModuleVisible(mod.id)}
                  aria-label={mod.visible ? `הסתר ${mod.title}` : `הצג ${mod.title}`}
                  className={mod.visible ? 'txt-accent' : 'txt-muted'}
                >
                  {mod.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                </IconButton>
                {mod.custom && (
                  <IconButton
                    variant="danger"
                    onClick={() => removeCustomModule(mod.id, mod.title)}
                    aria-label={`מחק ${mod.title}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </IconButton>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <form onSubmit={addCustomModule} className="space-y-3 border-t border-theme pt-4">
        <h3 className="text-sm font-bold txt-primary">הוספת מודול מותאם אישית</h3>
        <TextInput
          type="text"
          required
          value={newModTitle}
          onChange={(e) => setNewModTitle(e.target.value)}
          placeholder="כותרת מודול חדש"
        />
        <TextInput
          type="text"
          value={newModDesc}
          onChange={(e) => setNewModDesc(e.target.value)}
          placeholder="תיאור תפעולי קצר"
        />
        <div className="flex items-center gap-2">
          <SelectInput
            value={newModTarget}
            onChange={(e) => setNewModTarget(e.target.value as NavSectionId)}
            className="flex-1"
          >
            <option value="equipment">קישור אל: ציוד ומערכות</option>
            <option value="schedule">קישור אל: לוח טיפולים</option>
            <option value="faults">קישור אל: תקלות ופתרונות</option>
            <option value="contacts">קישור אל: אנשי קשר</option>
            <option value="documents">קישור אל: מסמכים</option>
          </SelectInput>
          <Button variant="primary" type="submit" className="h-10">
            <Plus className="h-4 w-4" />
            <span>הוסף מודול</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
