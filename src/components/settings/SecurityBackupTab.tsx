import { Download, KeyRound, RotateCcw, Upload } from 'lucide-react';
import { useRef } from 'react';
import { ElectroHubPersistedState } from '../../types/electrohub';
import {
  createDefaultState,
  parseImportedBackup,
  serializeBackupForExport,
} from '../../utils/storage';
import { Button } from '../ui';

interface SecurityBackupTabProps {
  state: ElectroHubPersistedState;
  onUpdateState: (updater: (prev: ElectroHubPersistedState) => ElectroHubPersistedState) => void;
  onNotify: (msg: string) => void;
  onRequestConfirm: (label: string, onConfirm: () => void) => void;
}

export function SecurityBackupTab({
  state,
  onUpdateState,
  onNotify,
  onRequestConfirm,
}: SecurityBackupTabProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleExportJson = () => {
    const blob = new Blob([serializeBackupForExport(state)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `electrohub-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotify('קובץ גיבוי JSON יוצא בהצלחה (ללא קוד PIN).');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = parseImportedBackup(text, state.pin);
      if (!result.ok) {
        onNotify(result.error);
        return;
      }
      onUpdateState(() => result.state);
      onNotify('הגיבוי יובא ושוחזר בהצלחה.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetDefaults = () => {
    onRequestConfirm('לשחזר את כל הנתונים וההגדרות לברירת המחדל?', () => {
      onUpdateState(() => createDefaultState());
      onNotify('הגדרות ונתוני ברירת המחדל שוחזרו.');
    });
  };

  return (
    <div className="space-y-6">
      <div className="control-radius space-y-2 border border-theme bg-inner p-4">
        <div className="flex items-center gap-2 text-sm font-bold txt-primary">
          <KeyRound className="h-4 w-4 txt-accent" />
          <h3>נעילת הגדרות בקוד PIN קבוע</h3>
        </div>
        <p className="text-xs leading-relaxed txt-secondary">
          הגישה לחלון ההגדרות ולעריכת הנתונים מוגנת באמצעות קוד PIN מערכתי קבוע שאינו ניתן לשינוי.
        </p>
      </div>

      <div className="space-y-3 border-t border-theme pt-5">
        <h3 className="text-sm font-bold txt-primary">ייצוא וייבוא גיבוי JSON</h3>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={handleExportJson}>
            <Download className="h-4 w-4" />
            <span>ייצוא גיבוי JSON</span>
          </Button>

          <Button variant="surface" onClick={() => fileInputRef.current?.click()}>
            <Upload className="h-4 w-4 txt-accent" />
            <span>ייבוא גיבוי JSON</span>
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />

          <Button variant="danger" onClick={handleResetDefaults}>
            <RotateCcw className="h-4 w-4" />
            <span>שחזור ברירת מחדל</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
