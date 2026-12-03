import { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { BlueprintBackground } from './components/BlueprintBackground';
import { PinModal } from './components/PinModal';
import { QuickSearchModal } from './components/QuickSearchModal';
import type { SettingsTab } from './components/SettingsDrawer';
import { TopBar } from './components/TopBar';
import { HomeView } from './components/views/HomeView';

const SettingsDrawer = lazy(() =>
  import('./components/SettingsDrawer').then((m) => ({ default: m.SettingsDrawer }))
);
const ModuleModal = lazy(() =>
  import('./components/modules/ModuleModal').then((m) => ({ default: m.ModuleModal }))
);
const ContactsView = lazy(() =>
  import('./components/views/ContactsView').then((m) => ({ default: m.ContactsView }))
);
const DocumentsView = lazy(() =>
  import('./components/views/DocumentsView').then((m) => ({ default: m.DocumentsView }))
);
const EquipmentView = lazy(() =>
  import('./components/views/EquipmentView').then((m) => ({ default: m.EquipmentView }))
);
const FaultsView = lazy(() =>
  import('./components/views/FaultsView').then((m) => ({ default: m.FaultsView }))
);
const ScheduleView = lazy(() =>
  import('./components/views/ScheduleView').then((m) => ({ default: m.ScheduleView }))
);
import {
  ElectroHubPersistedState,
  InteractiveModuleId,
  MaintenanceRule,
  NavSectionId,
  ThemeMode,
} from './types/electrohub';
import { SearchResultItem } from './utils/searchEngine';
import {
  applyAppearanceToDocument,
  loadPersistedState,
  savePersistedState,
} from './utils/storage';

const VALID_SECTIONS: readonly NavSectionId[] = [
  'home',
  'schedule',
  'faults',
  'equipment',
  'contacts',
  'documents',
];

function parseHashSection(): NavSectionId {
  if (typeof window === 'undefined') return 'home';
  const raw = window.location.hash.replace(/^#/, '') as NavSectionId;
  return VALID_SECTIONS.includes(raw) ? raw : 'home';
}

export default function App() {
  const [state, setState] = useState<ElectroHubPersistedState>(() => loadPersistedState());
  const [activeSection, setActiveSection] = useState<NavSectionId>(() => parseHashSection());
  const [sectionResetNonce, setSectionResetNonce] = useState(0);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInitialQuery, setSearchInitialQuery] = useState('');
  const [activeModuleId, setActiveModuleId] = useState<InteractiveModuleId | null>(null);

  // PIN-protected settings & inline schedule edit state
  const [settingsUnlocked, setSettingsUnlocked] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('appearance');
  const pendingPinCallbackRef = useRef<(() => void) | null>(null);

  // Persist to localStorage and apply CSS appearance variables
  useEffect(() => {
    savePersistedState(state);
    applyAppearanceToDocument(state.appearance);
  }, [state]);

  // Global keyboard shortcuts: Ctrl+K / Cmd+K for Quick Search, Escape to close modals
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchInitialQuery('');
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (searchOpen) setSearchOpen(false);
        else if (activeModuleId) setActiveModuleId(null);
        else if (pinModalOpen) setPinModalOpen(false);
        else if (settingsOpen) {
          setSettingsUnlocked(false);
          setSettingsOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [searchOpen, activeModuleId, pinModalOpen, settingsOpen]);

  const handleSetTheme = (mode: ThemeMode) => {
    setState((prev) => ({
      ...prev,
      appearance: { ...prev.appearance, theme: mode },
    }));
  };

  const handleOpenSearch = (initialQuery = '') => {
    setSearchInitialQuery(initialQuery);
    setSearchOpen(true);
  };

  const handleOpenSettings = (desiredTab: SettingsTab = 'appearance') => {
    pendingPinCallbackRef.current = null;
    setSettingsTab(desiredTab);
    setSettingsUnlocked(false);
    setPinModalOpen(true);
  };

  const requestPinAction = (callback: () => void) => {
    if (settingsUnlocked) {
      callback();
      return;
    }
    pendingPinCallbackRef.current = callback;
    setPinModalOpen(true);
  };

  const handleCloseSettings = () => {
    setSettingsUnlocked(false);
    setSettingsOpen(false);
  };

  // Sync browser history / URL hash for smooth Back/Forward navigation
  useEffect(() => {
    const handlePopState = () => {
      setActiveSection(parseHashSection());
      setHighlightedId(null);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const syncSectionHistory = (section: NavSectionId) => {
    const targetHash = section === 'home' ? '#home' : `#${section}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState({ section }, '', targetHash);
    }
  };

  const handleSelectSection = (section: NavSectionId) => {
    setActiveSection(section);
    setSectionResetNonce((n) => n + 1);
    setHighlightedId(null);
    syncSectionHistory(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSearchSelect = (item: SearchResultItem) => {
    setActiveSection(item.targetSection);
    setHighlightedId(item.itemId ?? null);
    syncSectionHistory(item.targetSection);
    if (!item.itemId) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAddMaintenanceRule = (rule: MaintenanceRule) => {
    setState((prev) => ({
      ...prev,
      data: {
        ...prev.data,
        maintenanceRules: [...prev.data.maintenanceRules, rule],
      },
    }));
  };

  const handleUpdateMaintenanceRule = (updated: MaintenanceRule) => {
    setState((prev) => ({
      ...prev,
      data: {
        ...prev.data,
        maintenanceRules: prev.data.maintenanceRules.map((r) =>
          r.id === updated.id ? updated : r
        ),
      },
    }));
  };

  const handleDeleteMaintenanceRule = (ruleId: string) => {
    setState((prev) => ({
      ...prev,
      data: {
        ...prev.data,
        maintenanceRules: prev.data.maintenanceRules.filter((r) => r.id !== ruleId),
      },
    }));
  };

  return (
    <div className="relative min-h-screen">
      <BlueprintBackground
        theme={state.appearance.theme}
        accentColor={state.appearance.accentColor}
        animationsEnabled={state.appearance.animationsEnabled}
      />

      <TopBar
        theme={state.appearance.theme}
        activeSection={activeSection}
        settingsOpen={settingsOpen}
        onSelectSection={handleSelectSection}
        onOpenSearch={handleOpenSearch}
        onOpenSettings={() => handleOpenSettings('appearance')}
        onSetTheme={handleSetTheme}
      />

      {/* Wide Desktop Workspace (1560px) padded for Vertical Brand Row + Docked Pull-Down Tabs */}
      <main className="relative z-10 mx-auto w-full max-w-[1560px] px-3 pt-28 pb-12 sm:px-6 sm:pt-32 lg:pt-36 print:max-w-none print:p-0">
        <div key={activeSection} className="animate-view-enter">
          <Suspense
            fallback={
              <div className="glass-card p-8 text-center text-sm txt-muted">טוען תצוגה...</div>
            }
          >
            {activeSection === 'home' && (
              <HomeView
                data={state.data}
                onNavigate={handleSelectSection}
                onOpenModule={setActiveModuleId}
                onOpenSettings={() => handleOpenSettings('modules')}
              />
            )}

            {activeSection === 'schedule' && (
              <ScheduleView
                rules={state.data.maintenanceRules}
                equipment={state.data.equipment}
                faultsCount={state.data.faults.length}
                completedOccurrences={state.data.completedOccurrences}
                highlightedId={highlightedId}
                settingsUnlocked={settingsUnlocked}
                onAddRule={handleAddMaintenanceRule}
                onUpdateRule={handleUpdateMaintenanceRule}
                onDeleteRule={handleDeleteMaintenanceRule}
                onRequirePin={requestPinAction}
                onOpenSettingsForEdit={() => handleOpenSettings('data')}
                onNavigate={handleSelectSection}
                onOpenEquipment={(eqId) => {
                  setActiveSection('equipment');
                  setHighlightedId(eqId);
                  syncSectionHistory('equipment');
                }}
                onOpenDocument={(docId) => {
                  setActiveSection('documents');
                  setHighlightedId(docId);
                  syncSectionHistory('documents');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {activeSection === 'faults' && (
              <FaultsView faults={state.data.faults} highlightedId={highlightedId} />
            )}

            {activeSection === 'equipment' && (
              <EquipmentView
                equipment={state.data.equipment}
                rules={state.data.maintenanceRules}
                highlightedId={highlightedId}
                resetNonce={sectionResetNonce}
                onOpenModule={setActiveModuleId}
                onOpenDocument={(docId) => {
                  setActiveSection('documents');
                  setHighlightedId(docId);
                  syncSectionHistory('documents');
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            )}

            {activeSection === 'contacts' && (
              <ContactsView contacts={state.data.contacts} highlightedId={highlightedId} />
            )}

            {activeSection === 'documents' && (
              <DocumentsView
                rules={state.data.maintenanceRules}
                initialDocId={highlightedId}
              />
            )}
          </Suspense>
        </div>
      </main>

      <QuickSearchModal
        open={searchOpen}
        initialQuery={searchInitialQuery}
        data={state.data}
        onClose={() => setSearchOpen(false)}
        onSelectResult={handleSearchSelect}
      />

      {activeModuleId && (
        <Suspense fallback={null}>
          <ModuleModal
            moduleId={activeModuleId}
            onSelectModule={setActiveModuleId}
            onClose={() => setActiveModuleId(null)}
          />
        </Suspense>
      )}

      <PinModal
        open={pinModalOpen}
        currentPin={state.pin}
        onUnlock={() => {
          setSettingsUnlocked(true);
          setPinModalOpen(false);
          const pending = pendingPinCallbackRef.current;
          pendingPinCallbackRef.current = null;
          if (pending) {
            pending();
          } else {
            setSettingsOpen(true);
          }
        }}
        onClose={() => {
          pendingPinCallbackRef.current = null;
          setPinModalOpen(false);
        }}
      />

      {settingsOpen && (
        <Suspense fallback={null}>
          <SettingsDrawer
            open={settingsOpen}
            state={state}
            initialTab={settingsTab}
            onUpdateState={setState}
            onClose={handleCloseSettings}
          />
        </Suspense>
      )}
    </div>
  );
}
