import {
  AlertTriangle,
  CalendarClock,
  Cpu,
  FileText,
  Home,
  Mic,
  MicOff,
  Moon,
  PhoneCall,
  Search,
  Settings,
  Sun,
} from 'lucide-react';
import { NavSectionId, ThemeMode } from '../types/electrohub';
import { useVoiceSearch } from '../utils/useVoiceSearch';
import { ElectricLogo } from './effects/ElectricLogo';

export const NAV_ITEMS: {
  id: NavSectionId;
  label: string;
  icon: typeof Home;
}[] = [
  { id: 'home', label: 'מסך הבית', icon: Home },
  { id: 'schedule', label: 'לוח טיפולים', icon: CalendarClock },
  { id: 'faults', label: 'תקלות ופתרונות', icon: AlertTriangle },
  { id: 'equipment', label: 'ציוד ומערכות', icon: Cpu },
  { id: 'contacts', label: 'אנשי קשר', icon: PhoneCall },
  { id: 'documents', label: 'מסמכים', icon: FileText },
];

interface TopBarProps {
  theme: ThemeMode;
  activeSection: NavSectionId;
  settingsOpen: boolean;
  onSelectSection: (section: NavSectionId) => void;
  onOpenSearch: (initialQuery?: string) => void;
  onOpenSettings: () => void;
  onSetTheme: (mode: ThemeMode) => void;
}

export function TopBar({
  theme,
  activeSection,
  settingsOpen,
  onSelectSection,
  onOpenSearch,
  onOpenSettings,
  onSetTheme,
}: TopBarProps) {
  const isDark = theme === 'dark';

  const { isListening, error: voiceError, toggleListening } = useVoiceSearch((transcript) => {
    onOpenSearch(transcript);
  });

  return (
    <header className="no-print pointer-events-none fixed inset-x-0 top-3 z-40 px-3 sm:px-6">
      <div className="mx-auto w-full max-w-[1560px]">
        {/* ROW 1: Vertical Brand Stack (Right) | Pill Search + Voice (Center) | Icon-Only Sun/Moon Toggle (Left) */}
        <div
          data-testid="floating-top-bar"
          className="glass-bar pointer-events-auto relative z-20 flex min-h-[62px] w-full items-center justify-between gap-3 px-3.5 py-2 sm:px-5"
        >
          {/* Right (RTL start): Sharp ElectroHub Wordmark + Institutional Line Stacked Below */}
          <div className="flex min-w-0 flex-col items-start justify-center gap-0.5 overflow-hidden">
            <ElectricLogo onClick={() => onSelectSection('home')} />

            <span
              className="hidden max-w-full items-center gap-1.5 truncate text-[11px] leading-tight txt-secondary lg:flex xl:text-xs"
              title="מעקב טיפולים ותחזוקת מערכות | אלקטרו-מכניקה | היחידה לשירותים טכניים | בית החולים ברזילי"
            >
              <span className="font-semibold txt-primary">מעקב טיפולים ותחזוקת מערכות</span>
              <span
                aria-hidden="true"
                className="inline-block h-3 w-[1.5px] shrink-0 rounded-full opacity-75"
                style={{ backgroundColor: 'var(--accent)' }}
              />
              <span>אלקטרו-מכניקה</span>
              <span
                aria-hidden="true"
                className="inline-block h-3 w-[1.5px] shrink-0 rounded-full opacity-75"
                style={{ backgroundColor: 'var(--accent)' }}
              />
              <span>היחידה לשירותים טכניים</span>
              <span
                aria-hidden="true"
                className="inline-block h-3 w-[1.5px] shrink-0 rounded-full opacity-75"
                style={{ backgroundColor: 'var(--accent)' }}
              />
              <span>בית החולים ברזילי</span>
            </span>

            <span className="hidden max-w-full truncate text-[11px] leading-tight txt-secondary sm:block lg:hidden">
              אלקטרו-מכניקה <span className="mx-1 txt-muted">|</span> בית החולים ברזילי
            </span>
          </div>

          {/* Center: Google-Style Pill Search Bar with Right-Aligned Magnifier & Voice Mic */}
          <div className="relative flex min-w-0 flex-1 items-center justify-center sm:max-w-[260px] xl:max-w-sm">
            <div className="search-pill flex h-9.5 w-full items-center gap-2 pr-3.5 pl-1.5">
              <button
                type="button"
                onClick={() => onOpenSearch()}
                aria-label="חיפוש באתר"
                className="flex min-w-0 flex-1 items-center gap-2 text-right focus:outline-none"
              >
                <Search className="h-4 w-4 shrink-0 txt-muted" />
                <span className="truncate text-xs txt-muted sm:text-[13px]">
                  {isListening ? 'מאזין להקלטה...' : 'חיפוש...'}
                </span>
              </button>

              <button
                type="button"
                onClick={toggleListening}
                aria-label={isListening ? 'עצור הקלטה קולית' : 'חיפוש קולי'}
                title={isListening ? 'עצור הקלטה' : 'חיפוש קולי (הקלטה)'}
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-all ${
                  isListening
                    ? 'bg-[var(--accent)] text-white shadow-[0_0_12px_rgba(var(--accent-rgb),0.75)] animate-pulse'
                    : 'txt-muted hover:bg-inner hover:txt-accent'
                }`}
              >
                {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
              </button>
            </div>

            {voiceError && (
              <div
                role="status"
                className="glass-panel absolute top-11 left-1/2 z-50 -translate-x-1/2 whitespace-nowrap px-3 py-1.5 text-[11px] font-bold txt-primary"
              >
                {voiceError}
              </div>
            )}
          </div>

          {/* Left (RTL end): Icon-Only Sun/Moon Animated Toggle */}
          <div className="flex shrink-0 items-center">
            <div
              dir="ltr"
              role="group"
              aria-label="בחירת מצב תצוגה"
              className="control-radius relative grid h-9 w-[76px] grid-cols-2 items-center border border-theme bg-inner p-0.5"
            >
              <span
                aria-hidden="true"
                className="sliding-pill top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] transition-transform duration-350 ease-[cubic-bezier(0.34,1.35,0.64,1)]"
                style={{
                  transform: isDark ? 'translateX(100%)' : 'translateX(0%)',
                }}
              />

              <button
                type="button"
                onClick={() => onSetTheme('light')}
                aria-label="מצב יום"
                title="מצב יום"
                aria-pressed={!isDark}
                className={`relative z-10 flex h-full items-center justify-center transition-colors duration-250 ${
                  !isDark ? 'text-white' : 'txt-secondary hover:txt-primary'
                }`}
              >
                <Sun
                  className={`h-4 w-4 transition-transform duration-350 ${
                    !isDark ? 'rotate-0 scale-105' : '-rotate-45 scale-90'
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => onSetTheme('dark')}
                aria-label="מצב לילה"
                title="מצב לילה"
                aria-pressed={isDark}
                className={`relative z-10 flex h-full items-center justify-center transition-colors duration-250 ${
                  isDark ? 'text-white' : 'txt-secondary hover:txt-primary'
                }`}
              >
                <Moon
                  className={`h-4 w-4 transition-transform duration-350 ${
                    isDark ? 'rotate-0 scale-105' : 'rotate-12 scale-90'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* ROW 2: 7 Uniform-Size Docked Pull-Down Tabs (6 Sections + Settings), Icon-Only on Mobile */}
        <nav
          aria-label="ניווט ראשי עליון"
          data-testid="docked-nav-bar"
          className="relative z-10 mx-auto -mt-[1px] grid w-full max-w-[980px] grid-cols-7 items-start gap-1 px-1 pb-3 sm:gap-1.5 sm:px-3"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = !settingsOpen && activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                aria-label={item.label}
                title={item.label}
                aria-current={isActive ? 'page' : undefined}
                data-active={isActive ? 'true' : 'false'}
                className="docked-nav-tab pointer-events-auto text-xs font-bold sm:text-[13px]"
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="hidden truncate md:inline">{item.label}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="הגדרות"
            title="הגדרות"
            data-active={settingsOpen ? 'true' : 'false'}
            className="docked-nav-tab pointer-events-auto text-xs font-bold sm:text-[13px]"
          >
            <Settings className="h-4 w-4 shrink-0" />
            <span className="hidden truncate md:inline">הגדרות</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
