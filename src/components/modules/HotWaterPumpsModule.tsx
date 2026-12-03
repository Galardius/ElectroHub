import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { FilterChipBar, IconButton, TelemetryStrip } from '../ui';

type PumpSelection = 'P1' | 'P2' | 'BOTH';

export function HotWaterPumpsModule() {
  const [pumpMode, setPumpMode] = useState<PumpSelection>('P1');
  const [vfdHz, setVfdHz] = useState<number>(45);
  const [bypassOpen, setBypassOpen] = useState<boolean>(false);

  const activeCount = pumpMode === 'BOTH' ? 2 : 1;
  const freqRatio = vfdHz / 50;
  const rpm = Math.round(2900 * freqRatio);
  const rawPressure = 2.1 + 2.8 * freqRatio * freqRatio + (activeCount === 2 ? 0.55 : 0);
  const pressureBar = bypassOpen ? Math.max(1.8, rawPressure - 1.15) : rawPressure;
  const flowRate = Number(
    (activeCount * 14.5 * freqRatio * (bypassOpen ? 0.82 : 1)).toFixed(1)
  );
  const currentA = Number((activeCount * 6.4 * Math.pow(freqRatio, 1.4)).toFixed(1));
  const supplyTemp = 62.0;
  const returnTemp = Number(
    (supplyTemp - (bypassOpen ? 7.4 : 4.8 + (50 - vfdHz) * 0.12)).toFixed(1)
  );

  const p1Active = pumpMode === 'P1' || pumpMode === 'BOTH';
  const p2Active = pumpMode === 'P2' || pumpMode === 'BOTH';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterChipBar
          options={[
            { id: 'P1', label: 'משאבה P1' },
            { id: 'P2', label: 'משאבה P2' },
            { id: 'BOTH', label: 'משולב P1+P2' },
          ]}
          activeId={pumpMode}
          onChange={(id) => setPumpMode(id as PumpSelection)}
        />

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5">
            <label htmlFor="vfd-slider" className="whitespace-nowrap text-xs font-bold txt-secondary">
              VFD:
            </label>
            <input
              id="vfd-slider"
              type="range"
              min={30}
              max={50}
              step={1}
              value={vfdHz}
              onChange={(e) => setVfdHz(Number(e.target.value))}
              className="w-28 accent-[var(--accent)] sm:w-36"
            />
            <span className="mono-num w-12 text-left text-xs font-bold txt-accent">{vfdHz} Hz</span>
          </div>

          <button
            type="button"
            onClick={() => setBypassOpen((v) => !v)}
            className={`control-radius border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              bypassOpen
                ? 'border-amber-500 bg-amber-500/20 text-amber-600 dark:text-amber-400'
                : 'border-theme bg-inner txt-secondary hover:txt-primary'
            }`}
          >
            {bypassOpen ? 'מעקף OPEN' : 'מעקף CLOSED'}
          </button>

          <IconButton
            onClick={() => {
              setPumpMode('P1');
              setVfdHz(45);
              setBypassOpen(false);
            }}
            aria-label="איפוס בקרה"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </IconButton>
        </div>
      </div>

      <TelemetryStrip
        columnsClassName="grid-cols-2 sm:grid-cols-5"
        items={[
          { label: 'לחץ קו', value: `${pressureBar.toFixed(2)} BAR`, valueClassName: 'txt-accent' },
          { label: 'ספיקה', value: `${flowRate} m³/h` },
          {
            label: 'מהירות / זרם',
            value: `${rpm} RPM · ${currentA} A`,
            valueClassName: 'text-sm txt-primary',
          },
          {
            label: 'אספקה (T-SUP)',
            value: `${supplyTemp.toFixed(1)} °C`,
            valueClassName: 'text-orange-600 dark:text-orange-400',
          },
          {
            label: 'חזרה (T-RET)',
            value: `${returnTemp.toFixed(1)} °C`,
            valueClassName:
              returnTemp < 55
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-emerald-600 dark:text-emerald-400',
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
          aria-label="תרשים אינטראקטיבי של מערכת סחרור מים חמים ומשאבות"
        >
          <defs>
            <pattern id="hwGrid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(148,163,184,0.09)" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width="760" height="320" fill="url(#hwGrid)" />

          <path d="M 145 140 H 215 V 90 H 275 M 215 140 V 190 H 275" stroke="var(--schematic-pipe)" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M 145 140 H 215" fill="none" stroke="var(--accent)" strokeWidth="3.2" className={vfdHz >= 45 ? 'pipe-flow-fast' : 'pipe-flow'} />
          {p1Active && (
            <path d="M 215 140 V 90 H 275" stroke="var(--accent)" strokeWidth="3" fill="none" className={vfdHz >= 45 ? 'pipe-flow-fast' : 'pipe-flow'} />
          )}
          {p2Active && (
            <path d="M 215 140 V 190 H 275" stroke="var(--accent)" strokeWidth="3" fill="none" className={vfdHz >= 45 ? 'pipe-flow-fast' : 'pipe-flow'} />
          )}

          <path d="M 335 90 H 410 V 140 H 615 M 335 190 H 410 V 140" stroke="var(--schematic-pipe)" strokeWidth="6" fill="none" strokeLinecap="round" />
          {p1Active && (
            <path d="M 335 90 H 410 V 140" stroke="var(--accent-light)" strokeWidth="3" fill="none" className={vfdHz >= 45 ? 'pipe-flow-fast' : 'pipe-flow'} />
          )}
          {p2Active && (
            <path d="M 335 190 H 410 V 140" stroke="var(--accent-light)" strokeWidth="3" fill="none" className={vfdHz >= 45 ? 'pipe-flow-fast' : 'pipe-flow'} />
          )}
          <path d="M 410 140 H 615" fill="none" stroke="var(--accent)" strokeWidth="3.5" className={vfdHz >= 45 ? 'pipe-flow-fast' : 'pipe-flow'} />

          <path d="M 215 90 V 42 H 505 V 140" stroke="var(--schematic-pipe)" strokeWidth="5" fill="none" strokeLinecap="round" />
          {bypassOpen && (
            <path d="M 505 140 V 42 H 215 V 90" stroke="#f59e0b" strokeWidth="3" fill="none" className="pipe-flow" />
          )}

          <path d="M 670 195 V 270 H 90 V 192" stroke="var(--schematic-pipe)" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M 670 195 V 270 H 90 V 192" stroke="#38bdf8" strokeWidth="3" fill="none" className="pipe-flow" />

          <rect x="30" y="88" width="115" height="104" rx="12" fill="var(--schematic-box-bg)" stroke="var(--accent)" strokeWidth="2" />
          <text x="87" y="122" textAnchor="middle" fill="var(--schematic-box-text)" fontSize="13" fontWeight="700">מחליף חום</text>
          <text x="87" y="142" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill="var(--accent)" fontFamily="var(--font-mono)" fontSize="12" fontWeight="700">62.0 °C</text>
          <text x="87" y="164" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill="var(--schematic-box-muted)" fontFamily="var(--font-mono)" fontSize="10">HX-MAIN-01</text>

          <g transform="translate(305, 90)">
            <circle r="28" fill="var(--schematic-box-bg)" stroke={p1Active ? '#10b981' : '#475569'} strokeWidth="2.5" />
            <text y="-2" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill="var(--schematic-box-text)" fontFamily="var(--font-mono)" fontSize="12" fontWeight="700">P1</text>
            <text y="14" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill={p1Active ? '#10b981' : '#64748b'} fontFamily="var(--font-mono)" fontSize="9">
              {p1Active ? `${vfdHz}Hz` : 'STBY'}
            </text>
          </g>

          <g transform="translate(305, 190)">
            <circle r="28" fill="var(--schematic-box-bg)" stroke={p2Active ? '#10b981' : '#475569'} strokeWidth="2.5" />
            <text y="-2" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill="var(--schematic-box-text)" fontFamily="var(--font-mono)" fontSize="12" fontWeight="700">P2</text>
            <text y="14" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill={p2Active ? '#10b981' : '#64748b'} fontFamily="var(--font-mono)" fontSize="9">
              {p2Active ? `${vfdHz}Hz` : 'STBY'}
            </text>
          </g>

          <g transform="translate(360, 42)">
            <rect x="-54" y="-15" width="108" height="30" rx="6" fill="var(--schematic-box-bg)" stroke={bypassOpen ? '#f59e0b' : '#475569'} strokeWidth="1.8" />
            <text y="4" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill={bypassOpen ? '#f59e0b' : 'var(--schematic-box-muted)'} fontFamily="var(--font-mono)" fontSize="10" fontWeight="700">
              BYPASS {bypassOpen ? 'OPEN' : 'SHUT'}
            </text>
          </g>

          <g transform="translate(540, 140)">
            <rect x="-42" y="-44" width="84" height="30" rx="6" fill="var(--schematic-box-bg)" stroke="var(--accent)" strokeWidth="1.4" />
            <text y="-25" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill="var(--accent)" fontFamily="var(--font-mono)" fontSize="11" fontWeight="700">
              {pressureBar.toFixed(2)} BAR
            </text>
            <line x1="0" y1="-14" x2="0" y2="0" stroke="var(--accent)" strokeWidth="1.5" />
          </g>

          <rect x="615" y="96" width="115" height="98" rx="12" fill="var(--schematic-box-bg)" stroke="#38bdf8" strokeWidth="2" />
          <text x="672" y="132" textAnchor="middle" fill="var(--schematic-box-text)" fontSize="12" fontWeight="700">אגפי האשפוז</text>
          <text x="672" y="152" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill="#38bdf8" fontFamily="var(--font-mono)" fontSize="11">{flowRate} m³/h</text>
          <text x="672" y="172" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill="var(--schematic-box-muted)" fontFamily="var(--font-mono)" fontSize="10">LOOP SUPPLY</text>

          <g transform="translate(380, 270)">
            <rect x="-78" y="-14" width="156" height="28" rx="6" fill="var(--schematic-box-bg)" stroke={returnTemp < 55 ? '#f59e0b' : '#10b981'} strokeWidth="1.5" />
            <text y="4" textAnchor="middle" direction="ltr" style={{ unicodeBidi: 'isolate' }} fill={returnTemp < 55 ? '#f59e0b' : '#10b981'} fontFamily="var(--font-mono)" fontSize="10" fontWeight="700">
              RETURN: {returnTemp.toFixed(1)} °C
            </text>
          </g>
        </svg>
      </div>

      <div
        className={`border-r-2 pr-3 text-sm txt-secondary ${
          bypassOpen ? 'border-amber-500' : 'border-[var(--accent)]'
        }`}
      >
        {bypassOpen
          ? 'מגוף המעקף פתוח: חלק מהספיקה חוזר לצד היניקה, לחץ האספקה יורד וטמפרטורת קו החזרה יורדת. יש לוודא שמירת טמפרטורת חזרה מעל 55°C.'
          : 'עבודה סגורה תקינה: בקר ה-VFD מייצב לחץ קו בהתאם לדרישה ומונע קוויטציה וחימום יתר של המיסבים.'}
      </div>
    </div>
  );
}
