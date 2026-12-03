import { useEffect, useRef, useState } from 'react';
import { AppearanceSettings, ElectroHubPersistedState } from '../types/electrohub';
import { AppearanceTab } from './settings/AppearanceTab';
import { DataEditorTab } from './settings/DataEditorTab';
import { ModulesTab } from './settings/ModulesTab';
import { SecurityBackupTab } from './settings/SecurityBackupTab';
import { Button, DrawerShell } from './ui';

interface SettingsDrawerProps {
  open: boolean;
  state: ElectroHubPersistedState;
  initialTab?: SettingsTab;
  onUpdateState: (updater: (prev: ElectroHubPersistedState) => ElectroHubPersistedState) => void;
  onClose: () => void;
}

export type SettingsTab = 'appearance' | 'modules' | 'data' | 'security';

export function SettingsDrawer({
  open,
  state,
  initialTab = 'appearance',
  onUpdateState,
  onClose,
}: SettingsDrawerProps) {
  const [tab, setTab] = useState<SettingsTab>(initialTab);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<{
    label: string;
    onConfirm: () => void;
  } | null>(null);

  const notifyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
      setPendingConfirm(null);
    }
  }, [open, initialTab]);

  useEffect(() => {
    return () => {
      if (notifyTimerRef.current !== null) {
        window.clearTimeout(notifyTimerRef.current);
      }
    };
  }, []);

  const notify = (msg: string) => {
    setFeedback(msg);
    if (notifyTimerRef.current !== null) {
      window.clearTimeout(notifyTimerRef.current);
    }
    notifyTimerRef.current = window.setTimeout(() => {
      setFeedback(null);
      notifyTimerRef.current = null;
    }, 2600);
  };

  const requestConfirm = (label: string, onConfirm: () => void) => {
    setPendingConfirm({ label, onConfirm });
  };

  const updateAppearance = (patch: Partial<AppearanceSettings>) => {
    onUpdateState((prev) => ({
      ...prev,
      appearance: { ...prev.appearance, ...patch },
    }));
  };

  return (
    <DrawerShell
      open={open}
      onClose={onClose}
      ariaLabel="פאנל הגדרות מערכת"
      title="הגדרות מערכת"
      closeLabel="סגור הגדרות"
    >
      {/* Settings Navigation Tabs */}
      <div className="grid grid-cols-4 gap-1 border-b border-theme p-2.5 text-xs font-bold">
        {(
          [
            ['appearance', 'מראה ותצוגה'],
            ['modules', 'מודולים'],
            ['data', 'עריכת נתונים'],
            ['security', 'PIN וגיבוי'],
          ] as [SettingsTab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`py-2 transition-all cursor-pointer ${
              tab === id ? 'btn-racing' : 'btn-surface txt-secondary hover:txt-primary'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {feedback && (
        <div
          role="status"
          className="border-b border-[var(--accent)] bg-[rgba(var(--accent-rgb),0.14)] px-5 py-2 text-xs font-bold txt-primary"
        >
          {feedback}
        </div>
      )}

      {pendingConfirm && (
        <div
          role="alertdialog"
          aria-label="אישור פעולה"
          className="flex items-center justify-between gap-3 border-b border-red-500/40 bg-red-500/10 px-5 py-2.5 text-xs"
        >
          <span className="font-bold txt-primary">{pendingConfirm.label}</span>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                pendingConfirm.onConfirm();
                setPendingConfirm(null);
              }}
              className="control-radius bg-red-600 px-3 py-1 font-bold text-white transition-colors hover:bg-red-500 cursor-pointer"
            >
              אישור
            </button>
            <Button variant="surface" size="sm" onClick={() => setPendingConfirm(null)}>
              ביטול
            </Button>
          </div>
        </div>
      )}

      {/* Content Body */}
      <div className="flex-1 space-y-6 overflow-y-auto p-5">
        {tab === 'appearance' && (
          <AppearanceTab
            appearance={state.appearance}
            onUpdateAppearance={updateAppearance}
          />
        )}

        {tab === 'modules' && (
          <ModulesTab
            modules={state.data.homeModules}
            onUpdateState={onUpdateState}
            onNotify={notify}
            onRequestConfirm={requestConfirm}
          />
        )}

        {tab === 'data' && (
          <DataEditorTab
            data={state.data}
            onUpdateState={onUpdateState}
            onNotify={notify}
            onRequestConfirm={requestConfirm}
          />
        )}

        {tab === 'security' && (
          <SecurityBackupTab
            state={state}
            onUpdateState={onUpdateState}
            onNotify={notify}
            onRequestConfirm={requestConfirm}
          />
        )}
      </div>
    </DrawerShell>
  );
}
