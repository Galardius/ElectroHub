import { Pause, Play, RotateCcw, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button, FilterChipBar, IconButton, TelemetryStrip } from '../ui';

interface AutoclaveStage {
  id: string;
  label: string;
  tempC: string;
  pressureBar: string;
  duration: string;
  vSteamIn: boolean;
  vExhaust: boolean;
  vVacuum: boolean;
  vAirIn: boolean;
  chamberFill: string;
  summary: string;
}

const STAGES: AutoclaveStage[] = [
  {
    id: 'prevac',
    label: '1. פרה-ואקום',
    tempC: '68.5 °C',
    pressureBar: '-0.82 BAR',
    duration: '06:00 min',
    vSteamIn: false,
    vExhaust: false,
    vVacuum: true,
    vAirIn: false,
    chamberFill: 'rgba(59, 130, 246, 0.14)',
    summary: 'משאבת הוואקום מפנה אוויר קר מהתא ב-3 פולסים להבטחת חדירת קיטור אחידה.',
  },
  {
    id: 'heating',
    label: '2. חימום ולחץ',
    tempC: '126.4 °C',
    pressureBar: '1.78 BAR',
    duration: '08:30 min',
    vSteamIn: true,
    vExhaust: false,
    vVacuum: false,
    vAirIn: false,
    chamberFill: 'rgba(var(--accent-rgb), 0.16)',
    summary: 'שסתום קיטור ראשי V-01 פתוח להזנת קיטור רווי מהגנרטור עד הגעה ל-134°C.',
  },
  {
    id: 'sterilize',
    label: '3. עיקור 134°C',
    tempC: '134.2 °C',
    pressureBar: '2.15 BAR',
    duration: '05:00 min',
    vSteamIn: true,
    vExhaust: false,
    vVacuum: false,
    vAirIn: false,
    chamberFill: 'rgba(var(--accent-rgb), 0.28)',
    summary: 'החזקת לחץ 2.15 BAR וטמפרטורה 134°C בפיקוח כפול של חיישני PT-100.',
  },
  {
    id: 'exhaust',
    label: '4. פליטת קיטור',
    tempC: '104.0 °C',
    pressureBar: '0.25 BAR',
    duration: '04:00 min',
    vSteamIn: false,
    vExhaust: true,
    vVacuum: false,
    vAirIn: false,
    chamberFill: 'rgba(245, 158, 11, 0.18)',
    summary: 'שסתום פליטה V-02 פורק קיטור דרך מעבה מים לניקוז בלחץ מבוקר.',
  },
  {
    id: 'drying',
    label: '5. ייבוש ואיזון',
    tempC: '84.0 °C',
    pressureBar: '-0.65 BAR',
    duration: '10:00 min',
    vSteamIn: false,
    vExhaust: false,
    vVacuum: true,
    vAirIn: true,
    chamberFill: 'rgba(16, 185, 129, 0.14)',
    summary: 'ייבוש בוואקום עמוק ולאחריו כניסת אוויר סטרילי דרך מסנן HEPA (V-03) לאיזון לחץ.',
  },
];

export function AutoclaveModule() {
  const [stageIndex, setStageIndex] = useState(2);
  const [autoPlay, setAutoPlay] = useState(false);
  const [leakFault, setLeakFault] = useState(false);

  useEffect(() => {
    if (!autoPlay) return;
    const timer = window.setInterval(() => {
      setStageIndex((prev) => (prev + 1) % STAGES.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, [autoPlay]);

  const stage = STAGES[stageIndex];
  const displayTemp = leakFault ? '117.6 °C' : stage.tempC;
  const displayPressure = leakFault ? '1.08 BAR' : stage.pressureBar;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <FilterChipBar
          options={STAGES.map((st, idx) => ({ id: String(idx), label: st.label }))}
          activeId={String(stageIndex)}
          onChange={(id) => {
            setAutoPlay(false);
            setStageIndex(Number(id));
          }}
        />

        <div className="flex items-center gap-2">
          <Button variant="surface" size="sm" onClick={() => setAutoPlay((v) => !v)}>
            {autoPlay ? (
              <Pause className="h-3.5 w-3.5 txt-accent" />
            ) : (
              <Play className="h-3.5 w-3.5 txt-accent" />
            )}
            <span>{autoPlay ? 'עצור' : 'הרצה אוטומטית'}</span>
          </Button>

          <button
            type="button"
            onClick={() => setLeakFault((v) => !v)}
            className={`control-radius flex items-center gap-1.5 border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              leakFault
                ? 'border-red-500 bg-red-500/20 text-red-600 dark:text-red-400'
                : 'border-theme bg-inner txt-secondary hover:border-red-500/50 hover:text-red-600 dark:hover:text-red-400'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>{leakFault ? 'אפס E-104' : 'הדמיית E-104'}</span>
          </button>

          <IconButton
            onClick={() => {
              setAutoPlay(false);
              setLeakFault(false);
              setStageIndex(0);
            }}
            aria-label="איפוס מחזור"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      </div>

      <TelemetryStrip
        columnsClassName="grid-cols-2 sm:grid-cols-4"
        items={[
          {
            label: 'טמפרטורת תא',
            value: displayTemp,
            valueClassName: leakFault ? 'text-red-600 dark:text-red-400' : 'txt-primary',
          },
          {
            label: 'לחץ תא',
            value: displayPressure,
            valueClassName: leakFault ? 'text-red-600 dark:text-red-400' : 'txt-accent',
          },
          { label: 'משך שלב', value: stage.duration },
          {
            label: 'בטיחות דלת',
            value: leakFault ? 'FAULT // E-104' : 'LOCKED // OK',
            valueClassName: `text-sm ${
              leakFault
                ? 'text-red-600 dark:text-red-400'
                : 'text-emerald-600 dark:text-emerald-400'
            }`,
          },
        ]}
      />

      <div
        className="pulse-border-surface control-radius overflow-hidden border border-theme p-3"
        style={{ background: 'var(--schematic-bg)' }}
      >
        <svg
          viewBox="0 0 760 320"
          className="h-auto w-full"
          role="img"
          aria-label="תרשים אינטראקטיבי של מחזור עיקור באוטוקלאב"
        >
          <defs>
            <pattern id="acGrid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(148,163,184,0.09)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="760" height="320" fill="url(#acGrid)" />

          <path d="M 135 120 H 270" fill="none" stroke="var(--schematic-pipe)" strokeWidth="6" strokeLinecap="round" />
          {stage.vSteamIn && !leakFault && (
            <path d="M 135 120 H 270" fill="none" stroke="var(--accent)" strokeWidth="3.5" className="pipe-flow-fast" />
          )}

          <path d="M 380 42 V 82" fill="none" stroke="var(--schematic-pipe)" strokeWidth="5" strokeLinecap="round" />
          {stage.vAirIn && (
            <path d="M 380 42 V 82" fill="none" stroke="#10b981" strokeWidth="3" className="pipe-flow" />
          )}

          <path d="M 490 120 H 620 V 210" fill="none" stroke="var(--schematic-pipe)" strokeWidth="6" strokeLinecap="round" />
          {stage.vExhaust && (
            <path d="M 490 120 H 620 V 210" fill="none" stroke="#f59e0b" strokeWidth="3.5" className="pipe-flow-fast" />
          )}

          <path d="M 380 218 V 262 H 555" fill="none" stroke="var(--schematic-pipe)" strokeWidth="6" strokeLinecap="round" />
          {stage.vVacuum && (
            <path d="M 380 218 V 262 H 555" fill="none" stroke="#3b82f6" strokeWidth="3.5" className="pipe-flow" />
          )}

          <rect x="30" y="78" width="105" height="96" rx="10" fill="var(--schematic-box-bg)" stroke={stage.vSteamIn ? 'var(--accent)' : '#475569'} strokeWidth="2" />
          <text x="82" y="114" textAnchor="middle" fill="var(--schematic-box-text)" fontSize="13" fontWeight="700">גנרטור קיטור</text>
          <text x="82" y="136" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill="var(--accent)" fontFamily="var(--font-mono)" fontSize="11">36 kW</text>
          <text x="82" y="156" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill="var(--schematic-box-muted)" fontFamily="var(--font-mono)" fontSize="10">2.6 BAR</text>

          <g transform="translate(198, 120)">
            <circle r="16" fill="var(--schematic-box-bg)" stroke={stage.vSteamIn && !leakFault ? 'var(--accent)' : '#64748b'} strokeWidth="2.2" />
            <text y="4" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill="var(--schematic-box-text)" fontFamily="var(--font-mono)" fontSize="10" fontWeight="700">V-01</text>
            <text y="32" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill={stage.vSteamIn && !leakFault ? 'var(--accent)' : '#64748b'} fontFamily="var(--font-mono)" fontSize="9">
              {stage.vSteamIn && !leakFault ? 'OPEN' : 'CLOSED'}
            </text>
          </g>

          <g transform="translate(380, 32)">
            <rect x="-56" y="-16" width="112" height="28" rx="6" fill="var(--schematic-box-bg)" stroke={stage.vAirIn ? '#10b981' : '#475569'} strokeWidth="1.5" />
            <text y="2" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill={stage.vAirIn ? '#10b981' : 'var(--schematic-box-muted)'} fontFamily="var(--font-mono)" fontSize="10" fontWeight="700">
              V-03 HEPA {stage.vAirIn ? 'OPEN' : 'SHUT'}
            </text>
          </g>

          <rect
            x="270"
            y="82"
            width="220"
            height="136"
            rx="14"
            fill={leakFault ? 'rgba(239, 68, 68, 0.18)' : stage.chamberFill}
            stroke={leakFault ? '#ef4444' : 'var(--accent)'}
            strokeWidth="2.5"
          />
          <rect x="282" y="94" width="196" height="112" rx="8" fill="none" stroke="var(--border-subtle)" strokeDasharray="5 4" />
          <text x="380" y="120" textAnchor="middle" fill="var(--text-primary)" fontSize="14" fontWeight="700">תא עיקור ראשי (510L)</text>
          <text x="380" y="148" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill={leakFault ? '#ef4444' : 'var(--accent)'} fontFamily="var(--font-mono)" fontSize="16" fontWeight="700">
            {displayTemp}
          </text>
          <text x="380" y="172" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill="var(--text-primary)" fontFamily="var(--font-mono)" fontSize="13">
            {displayPressure}
          </text>
          <text x="380" y="196" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill={leakFault ? '#ef4444' : 'var(--text-muted)'} fontFamily="var(--font-mono)" fontSize="10">
            {leakFault ? 'DOOR SEAL LEAK' : 'PT-100 DUAL OK'}
          </text>

          <g transform="translate(555, 120)">
            <circle r="16" fill="var(--schematic-box-bg)" stroke={stage.vExhaust ? '#f59e0b' : '#64748b'} strokeWidth="2.2" />
            <text y="4" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill="var(--schematic-box-text)" fontFamily="var(--font-mono)" fontSize="10" fontWeight="700">V-02</text>
            <text y="32" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill={stage.vExhaust ? '#f59e0b' : '#64748b'} fontFamily="var(--font-mono)" fontSize="9">
              {stage.vExhaust ? 'OPEN' : 'CLOSED'}
            </text>
          </g>

          <g transform="translate(465, 262)">
            <circle r="22" fill="var(--schematic-box-bg)" stroke={stage.vVacuum ? '#3b82f6' : '#475569'} strokeWidth="2" />
            <text y="4" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill="var(--schematic-box-text)" fontFamily="var(--font-mono)" fontSize="10" fontWeight="700">VAC</text>
            <text y="36" textAnchor="middle" fill={stage.vVacuum ? '#3b82f6' : 'var(--text-muted)'} fontSize="11">משאבת ואקום</text>
          </g>

          <rect x="555" y="210" width="145" height="72" rx="10" fill="var(--schematic-box-bg)" stroke={stage.vExhaust || stage.vVacuum ? '#3b82f6' : '#475569'} strokeWidth="1.8" />
          <text x="627" y="242" textAnchor="middle" fill="var(--schematic-box-text)" fontSize="12" fontWeight="700">מעבה וניקוז</text>
          <text x="627" y="262" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill="var(--schematic-box-muted)" fontFamily="var(--font-mono)" fontSize="10">DRAIN &lt; 60°C</text>
        </svg>
      </div>

      <div
        className={`border-r-2 pr-3 text-sm txt-secondary ${
          leakFault ? 'border-red-500' : 'border-[var(--accent)]'
        }`}
      >
        {leakFault
          ? 'הדמיית תקלה E-104: ירידת לחץ חריגה בשל דליפת אטם דלת או שסתום פליטה V-02 פתוח חלקית. יש לבדוק אטימות ולהריץ Vacuum Leak Test.'
          : stage.summary}
      </div>
    </div>
  );
}
