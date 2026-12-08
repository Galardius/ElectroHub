import { useEffect, useMemo, useState } from 'react';
import BottomSheet from './components/BottomSheet.jsx';
import {
  IconBell,
  IconCalendar,
  IconClipboard,
  IconHome,
  IconMonitor,
  IconMoon,
  IconPhone,
  IconSearch,
  IconSun,
  IconWrench,
} from './components/MobileIcons.jsx';
import './MobileFieldApp.css';
import { emitStorageSync, getContent, KEYS, readJson, writeJson } from './utils/fieldStorage.js';
import FieldFaultsView from './views/FieldFaultsView.jsx';
import FieldHomeView from './views/FieldHomeView.jsx';
import FieldInspectionsView from './views/FieldInspectionsView.jsx';
import FieldScheduleView from './views/FieldScheduleView.jsx';

export default function MobileFieldApp({ onSwitchToDesktop }) {
  const content = getContent();
  const [activeTab, setActiveTab] = useState('home'); // 'home' | 'faults' | 'schedule' | 'inspections'
  const [newFaultSignal, setNewFaultSignal] = useState(0);
  const [searchOpen, setSearchOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : true
  );

  const [counts, setCounts] = useState(() => ({
    openFaults: readJson(KEYS.FIELD_FAULTS, []).filter((f) => f.status !== 'resolved').length,
    defects: readJson(KEYS.DEFECTS, []).length,
    drafts: readJson(KEYS.DRAFTS, []).length,
  }));

  useEffect(() => {
    const syncCounts = () => {
      setCounts({
        openFaults: readJson(KEYS.FIELD_FAULTS, []).filter((f) => f.status !== 'resolved').length,
        defects: readJson(KEYS.DEFECTS, []).length,
        drafts: readJson(KEYS.DRAFTS, []).length,
      });
    };
    window.addEventListener('eh-field-storage-sync', syncCounts);
    return () => window.removeEventListener('eh-field-storage-sync', syncCounts);
  }, []);

  const toggleTheme = () => {
    if (typeof window.toggleTheme === 'function') {
      window.toggleTheme();
      setIsDark(document.documentElement.classList.contains('dark'));
    } else {
      const nextDark = !document.documentElement.classList.contains('dark');
      document.documentElement.classList.toggle('dark', nextDark);
      try {
        localStorage.setItem('electrohub_theme', nextDark ? 'dark' : 'light');
      } catch {}
      setIsDark(nextDark);
    }
  };

  const handleOpenNewFault = () => {
    setActiveTab('faults');
    setNewFaultSignal((n) => n + 1);
  };

  const quickSearchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const contacts = content.itemsByPath?.contacts || [];
    const faults = content.itemsByPath?.faults || [];
    if (!q) {
      return {
        contacts: contacts.filter((c) => c.phone).slice(0, 6),
        faults: [],
      };
    }
    return {
      contacts: contacts
        .filter((c) => `${c.title || ''} ${c.domain || ''} ${c.phone || ''}`.toLowerCase().includes(q))
        .slice(0, 6),
      faults: faults
        .filter((f) => `${f.title || ''} ${f.code || ''} ${f.fix || ''}`.toLowerCase().includes(q))
        .slice(0, 5),
    };
  }, [searchQuery, content]);

  const draftsList = useMemo(() => (bellOpen ? readJson(KEYS.DRAFTS, []) : []), [bellOpen]);
  const defectsList = useMemo(() => (bellOpen ? readJson(KEYS.DEFECTS, []) : []), [bellOpen]);

  const totalFaultBadge = counts.openFaults + counts.defects;
  const totalBellBadge = counts.drafts + counts.defects;

  return (
    <div className="eh-mob-root" dir="rtl">
      {/* Compact One UI Top Header */}
      <header className="eh-mob-header no-print">
        <div className="eh-mob-header-inner">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-1.5 font-title text-headline-md font-extrabold tracking-tight"
          >
            <span>{content.header?.brandPrefix || 'Electro'}</span>
            <span className="text-racing">{content.header?.brandAccent || 'Hub'}</span>
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="חיפוש מהיר"
              className="eh-mob-icon-btn"
            >
              <IconSearch className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setBellOpen(true)}
              aria-label="התראות"
              className="eh-mob-icon-btn"
            >
              <IconBell className="w-4 h-4" />
              {totalBellBadge > 0 && <span className="eh-mob-badge-dot">{totalBellBadge}</span>}
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="החלף מצב תצוגה"
              className="eh-mob-icon-btn"
            >
              {isDark ? <IconSun className="w-4 h-4" /> : <IconMoon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onSwitchToDesktop}
              aria-label="עבור לתצוגת מחשב"
              title="תצוגת מחשב מלאה"
              className="eh-mob-icon-btn"
            >
              <IconMonitor className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Active Mobile View */}
      <main className="eh-mob-main">
        {activeTab === 'home' && (
          <FieldHomeView
            onNavigateTab={setActiveTab}
            onOpenNewFault={handleOpenNewFault}
            onOpenSearch={() => setSearchOpen(true)}
          />
        )}
        {activeTab === 'faults' && <FieldFaultsView openNewSignal={newFaultSignal} />}
        {activeTab === 'schedule' && <FieldScheduleView />}
        {activeTab === 'inspections' && <FieldInspectionsView />}
      </main>

      {/* One UI Bottom Navigation Bar */}
      <nav className="eh-mob-bottom-nav no-print" aria-label="ניווט שטח">
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          className={`eh-mob-tab-btn ${activeTab === 'home' ? 'is-active' : ''}`}
        >
          <IconHome className="w-5 h-5" />
          <span>שטח</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('faults')}
          className={`eh-mob-tab-btn ${activeTab === 'faults' ? 'is-active' : ''}`}
        >
          <IconWrench className="w-5 h-5" />
          <span>תקלות</span>
          {totalFaultBadge > 0 && <span className="eh-mob-tab-badge">{totalFaultBadge}</span>}
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('schedule')}
          className={`eh-mob-tab-btn ${activeTab === 'schedule' ? 'is-active' : ''}`}
        >
          <IconCalendar className="w-5 h-5" />
          <span>טיפולים</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('inspections')}
          className={`eh-mob-tab-btn ${activeTab === 'inspections' ? 'is-active' : ''}`}
        >
          <IconClipboard className="w-5 h-5" />
          <span>ביקורות</span>
        </button>
      </nav>

      {/* Quick Search Bottom Sheet (Vendors & Faults) */}
      <BottomSheet
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="חיפוש מהיר בשטח"
        subtitle="ספקים לחיוג מיידי וספר תקלות"
      >
        <div className="flex flex-col gap-3">
          <div className="tactile-search flex items-center gap-2.5 px-3 h-10">
            <IconSearch className="w-4 h-4 text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0" />
            <input
              type="search"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="הקלד שם ספק, מכונה או קוד תקלה..."
              className="w-full min-w-0 flex-1 bg-transparent border-0 p-0 pr-1 text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant dark:placeholder:text-dark-on-surface-variant focus:ring-0 focus:outline-none"
            />
          </div>

          {quickSearchResults.contacts.length > 0 && (
            <div className="flex flex-col gap-2">
              <span className="font-label text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                ספקים ואנשי קשר
              </span>
              {quickSearchResults.contacts.map((c) => (
                <div key={c.id || c.title} className="soft-card p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                      {c.title}
                    </div>
                    <div className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {c.domain}
                    </div>
                  </div>
                  {c.phone && (
                    <a
                      href={`tel:${String(c.phone).replace(/[^\d+*#]/g, '')}`}
                      dir="ltr"
                      className="h-9 px-3 rounded-[10px] eh-pill-active inline-flex items-center gap-1.5 font-tech text-tech-sm shrink-0"
                    >
                      <IconPhone className="w-3.5 h-3.5" />
                      <span>{c.phone}</span>
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}

          {quickSearchResults.faults.length > 0 && (
            <div className="flex flex-col gap-2">
              <span className="font-label text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                פתרונות מספר תקלות
              </span>
              {quickSearchResults.faults.map((f) => (
                <button
                  key={f.id || f.title}
                  type="button"
                  onClick={() => {
                    setSearchOpen(false);
                    setActiveTab('faults');
                  }}
                  className="soft-card p-3 flex flex-col gap-1 text-right"
                >
                  <span className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                    {f.title}
                  </span>
                  {f.code && (
                    <span className="font-tech text-tech-sm text-racing" dir="ltr">
                      {f.code}
                    </span>
                  )}
                  <span className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2">
                    {f.fix}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </BottomSheet>

      {/* Notifications Bottom Sheet */}
      <BottomSheet
        open={bellOpen}
        onClose={() => setBellOpen(false)}
        title="התראות וליקויים פתוחים"
      >
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-2">
            <span className="font-label text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              טיוטות ביקורת ({draftsList.length})
            </span>
            {draftsList.length === 0 ? (
              <div className="soft-card p-3 font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                אין טיוטות ממתינות.
              </div>
            ) : (
              draftsList.map((d, i) => (
                <div key={`${d.title}-${i}`} className="soft-card p-3 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
                      {d.title}
                    </div>
                    <div className="font-tech text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant" dir="ltr">
                      {d.date}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setBellOpen(false);
                      setActiveTab('inspections');
                    }}
                    className="h-8 px-3 rounded-[9px] eh-pill-active font-title text-tech-sm"
                  >
                    המשך
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="flex flex-col gap-2">
            <span className="font-label text-tech-sm text-external-bright">
              ליקויים מביקורות ({defectsList.length})
            </span>
            {defectsList.length === 0 ? (
              <div className="soft-card p-3 font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                אין ליקויים פתוחים.
              </div>
            ) : (
              defectsList.map((def, idx) => (
                <div key={`${def.item}-${idx}`} className="soft-card p-3 border-external flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface truncate">
                      {def.item}
                    </div>
                    <div className="font-tech text-tech-sm text-light-on-surface-variant dark:text-dark-on-surface-variant" dir="ltr">
                      {def.date}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const next = defectsList.filter((_, i) => i !== idx);
                      writeJson(KEYS.DEFECTS, next);
                      emitStorageSync();
                      setBellOpen(false);
                    }}
                    className="h-8 px-2.5 rounded-[8px] eh-badge-external font-label text-tech-sm shrink-0"
                  >
                    סגור
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </BottomSheet>
    </div>
  );
}
