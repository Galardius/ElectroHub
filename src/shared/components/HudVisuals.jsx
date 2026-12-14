import { memo } from 'react';

/* ==========================================================================
   ElectroHub 3.0 — Precision SVG Visual Components
   • ElectroHubLogo: Metallic animated wordmark with subtle electrical arcs
   • CentralHudRings: 3-ring mechanical HUD instrument (60s / 35s rev / 20s)
   • HudCategorySchematic: 6 synchronized animated category illustrations
   • CardBlueprintBg: 4–7% opacity engineering blueprint card backdrops
   • CategoryIcon: 30px precision outline category icons
   All visuals consume shared semantic CSS variables (--eh-accent, --eh-energy).
   ========================================================================== */

const OUTER_TICKS = Array.from({ length: 72 }, (_, i) => {
  const deg = i * 5;
  const rad = (deg * Math.PI) / 180;
  const isMajor = i % 6 === 0;
  const isMid = i % 3 === 0;
  const rOuter = 148;
  const rInner = isMajor ? 139 : isMid ? 142.5 : 144.5;
  return {
    key: deg,
    isMajor,
    x1: (160 + rInner * Math.cos(rad)).toFixed(2),
    y1: (160 + rInner * Math.sin(rad)).toFixed(2),
    x2: (160 + rOuter * Math.cos(rad)).toFixed(2),
    y2: (160 + rOuter * Math.sin(rad)).toFixed(2),
  };
});

/** Build a precision spur gear SVG path centered at (0,0). */
function buildGearPath(teeth, outerR, rootR) {
  const step = (Math.PI * 2) / teeth;
  const pts = [];
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.18;
    const a2 = a0 + step * 0.34;
    const a3 = a0 + step * 0.64;
    const a4 = a0 + step * 0.80;
    pts.push(
      `${(rootR * Math.cos(a0)).toFixed(2)},${(rootR * Math.sin(a0)).toFixed(2)}`,
      `${(rootR * Math.cos(a1)).toFixed(2)},${(rootR * Math.sin(a1)).toFixed(2)}`,
      `${(outerR * Math.cos(a2)).toFixed(2)},${(outerR * Math.sin(a2)).toFixed(2)}`,
      `${(outerR * Math.cos(a3)).toFixed(2)},${(outerR * Math.sin(a3)).toFixed(2)}`,
      `${(rootR * Math.cos(a4)).toFixed(2)},${(rootR * Math.sin(a4)).toFixed(2)}`
    );
  }
  return `M ${pts[0]} L ${pts.slice(1).join(' L ')} Z`;
}

const GEAR_MAIN_PATH = buildGearPath(12, 34, 27);
const GEAR_SEC_PATH = buildGearPath(8, 23, 17);
const GEAR_SMALL_PATH = buildGearPath(6, 15, 10.5);

export const ElectroHubLogo = memo(function ElectroHubLogo() {
  return (
    <div className="rx-brand-lockup" dir="ltr" aria-label="ElectroHub 3.0">
      <svg
        className="rx-brand-emblem"
        viewBox="0 0 44 44"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="eh-emblem-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--eh-accent)" />
            <stop offset="100%" stopColor="var(--eh-energy)" />
          </linearGradient>
        </defs>
        <circle
          cx="22"
          cy="22"
          r="18.5"
          stroke="var(--eh-accent)"
          strokeOpacity="0.28"
          strokeWidth="1"
          strokeDasharray="6 4"
          className="rx-logo-orbit"
        />
        <circle
          cx="22"
          cy="22"
          r="14.5"
          stroke="url(#eh-emblem-grad)"
          strokeWidth="1.4"
          strokeOpacity="0.85"
          strokeDasharray="52 16 14 10"
        />
        <path
          d="M23.5 11.5L15.8 23.2H22L20.5 32.5L28.2 20.8H22L23.5 11.5Z"
          fill="url(#eh-emblem-grad)"
        />
        {/* Occasional delicate micro electrical arcs */}
        <path
          d="M8.5 16.5 L11.2 18.2 L9.8 20.1"
          stroke="var(--eh-energy)"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="rx-logo-arc rx-logo-arc-a"
        />
        <path
          d="M35.5 27.5 L32.8 25.8 L34.2 23.9"
          stroke="var(--eh-accent)"
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="rx-logo-arc rx-logo-arc-b"
        />
      </svg>

      <div className="rx-brand-wordmark-wrap">
        <span className="rx-brand-wordmark">
          <span className="rx-brand-metal">Electro</span>
          <span className="rx-brand-accent">Hub</span>
          <span className="rx-brand-sheen" aria-hidden="true" />
        </span>
        <span className="rx-brand-version">3.0</span>
        <svg className="rx-brand-sparkline" viewBox="0 0 180 10" fill="none" aria-hidden="true">
          <line x1="0" y1="5" x2="180" y2="5" stroke="var(--eh-accent)" strokeOpacity="0.2" strokeWidth="1" />
          <path
            d="M46 5 L62 5 L66 2 L70 8 L74 4 L78 5 L134 5"
            stroke="var(--eh-energy)"
            strokeWidth="1.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="rx-logo-arc-line"
          />
        </svg>
      </div>
    </div>
  );
});

export const CentralHudRings = memo(function CentralHudRings({ activeCategory }) {
  const isInteractive = Boolean(activeCategory);
  return (
    <svg
      className={`rx-hud-svg${isInteractive ? ' is-engaged' : ''}`}
      viewBox="0 0 320 320"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="eh-hud-core-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--eh-accent)" stopOpacity="0.20" />
          <stop offset="58%" stopColor="var(--eh-energy)" stopOpacity="0.06" />
          <stop offset="100%" stopColor="var(--eh-accent)" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="eh-hud-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="var(--eh-accent)" />
          <stop offset="100%" stopColor="var(--eh-energy)" />
        </linearGradient>
        <linearGradient id="eh-hud-bevel" x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="var(--rx-hud-rim-top)" />
          <stop offset="100%" stopColor="var(--rx-hud-rim-bottom)" />
        </linearGradient>
      </defs>

      {/* Atmospheric core breathing illumination */}
      <circle cx="160" cy="160" r="154" fill="url(#eh-hud-core-glow)" className="rx-hud-breathe" />

      {/* Outer mechanical ring — 60s clockwise */}
      <g className="rx-ring-layer rx-ring-outer-rot">
        <circle cx="160" cy="160" r="149" className="rx-hud-hairline" />
        <circle
          cx="160"
          cy="160"
          r="146"
          stroke="var(--eh-accent)"
          strokeOpacity="0.30"
          strokeWidth="1.2"
          strokeDasharray="46 18 14 22 60 20"
        />
        {OUTER_TICKS.map((t) => (
          <line
            key={t.key}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            className={t.isMajor ? 'rx-hud-tick-major' : 'rx-hud-tick-minor'}
          />
        ))}
        {/* Minimal orbital energy particles */}
        <circle cx="160" cy="11" r="2.2" fill="var(--eh-energy)" className="rx-hud-particle" />
        <circle cx="309" cy="160" r="1.8" fill="var(--eh-accent)" className="rx-hud-particle" />
        <circle cx="160" cy="309" r="2.0" fill="var(--eh-energy)" className="rx-hud-particle" />
        <circle cx="11" cy="160" r="1.6" fill="var(--eh-accent)" className="rx-hud-particle" />
      </g>

      {/* Middle mechanical ring — 35s counter-clockwise */}
      <g className="rx-ring-layer rx-ring-mid-rot">
        <circle cx="160" cy="160" r="131" className="rx-hud-track-mid" />
        <circle
          cx="160"
          cy="160"
          r="125"
          stroke="url(#eh-hud-ring-grad)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeDasharray="88 34 52 28 74 36"
          className="rx-hud-arc-mid"
        />
        <circle
          cx="160"
          cy="160"
          r="119"
          stroke="var(--eh-energy)"
          strokeOpacity="0.32"
          strokeWidth="1"
          strokeDasharray="3 9"
        />
        {/* Calibration index nodes */}
        <circle cx="160" cy="35" r="2.6" fill="var(--eh-energy)" />
        <circle cx="285" cy="160" r="2.2" fill="var(--eh-accent)" />
        <circle cx="160" cy="285" r="2.6" fill="var(--eh-energy)" />
        <circle cx="35" cy="160" r="2.2" fill="var(--eh-accent)" />
      </g>

      {/* Inner mechanical ring — 20s clockwise */}
      <g className="rx-ring-layer rx-ring-inner-rot">
        <circle
          cx="160"
          cy="160"
          r="109"
          stroke="var(--eh-accent)"
          strokeOpacity="0.52"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeDasharray="58 26 18 20 82 30"
        />
        <circle
          cx="160"
          cy="160"
          r="104"
          stroke="var(--eh-energy)"
          strokeOpacity="0.22"
          strokeWidth="1"
          strokeDasharray="12 18"
        />
        {/* Micro vernier notches */}
        <path d="M160 51 L160 57 M269 160 L263 160 M160 269 L160 263 M51 160 L57 160" stroke="var(--eh-energy)" strokeWidth="1.5" strokeLinecap="round" />
      </g>

      {/* Stationary 3D-depth glass instrument housing */}
      <circle cx="160" cy="160" r="97" className="rx-hud-disc-bg" />
      <circle cx="160" cy="160" r="97" stroke="url(#eh-hud-bevel)" strokeWidth="1.25" />
      <circle cx="160" cy="160" r="91" className="rx-hud-inner-hairline" />

      {/* Precision cardinal crosshair fiducials */}
      <g className="rx-hud-fiducials">
        <line x1="160" y1="65" x2="160" y2="71" />
        <line x1="160" y1="249" x2="160" y2="255" />
        <line x1="65" y1="160" x2="71" y2="160" />
        <line x1="249" y1="160" x2="255" y2="160" />
      </g>
    </svg>
  );
});

export const HudEnergyCore = memo(function HudEnergyCore() {
  return (
    <svg
      className="rx-core-svg"
      viewBox="0 0 180 180"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="eh-core-atmosphere" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--eh-energy)" stopOpacity="0.34" />
          <stop offset="34%" stopColor="var(--eh-accent)" stopOpacity="0.18" />
          <stop offset="68%" stopColor="var(--eh-accent)" stopOpacity="0.05" />
          <stop offset="100%" stopColor="var(--eh-accent)" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="eh-core-nucleus" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--rx-core-center)" stopOpacity="1" />
          <stop offset="30%" stopColor="var(--eh-energy)" stopOpacity="0.95" />
          <stop offset="64%" stopColor="var(--eh-accent)" stopOpacity="0.52" />
          <stop offset="100%" stopColor="var(--eh-accent)" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Atmospheric radial depth glow */}
      <circle cx="90" cy="90" r="76" fill="url(#eh-core-atmosphere)" className="rx-core-breathe" />

      {/* Gentle outward expanding energy waves */}
      <circle cx="90" cy="90" r="24" stroke="var(--eh-energy)" strokeWidth="1.15" className="rx-core-wave rx-core-wave-1" />
      <circle cx="90" cy="90" r="24" stroke="var(--eh-accent)" strokeWidth="1" className="rx-core-wave rx-core-wave-2" />

      {/* Restrained delicate electrical field filaments */}
      <g className="rx-core-field-rot">
        <circle
          cx="90"
          cy="90"
          r="30"
          stroke="var(--eh-accent)"
          strokeOpacity="0.28"
          strokeWidth="0.9"
          strokeDasharray="10 14 4 12"
        />
        <path
          d="M90 56 A34 34 0 0 1 114 66"
          stroke="var(--eh-energy)"
          strokeWidth="1.15"
          strokeLinecap="round"
          className="rx-core-arc rx-core-arc-a"
        />
        <path
          d="M90 124 A34 34 0 0 1 66 114"
          stroke="var(--eh-accent)"
          strokeWidth="1.15"
          strokeLinecap="round"
          className="rx-core-arc rx-core-arc-b"
        />
      </g>

      {/* Subtle inner containment ring */}
      <circle cx="90" cy="90" r="19" stroke="var(--eh-energy)" strokeOpacity="0.32" strokeWidth="0.9" />

      {/* Concentrated luminous blue-white energy source */}
      <circle cx="90" cy="90" r="18" fill="url(#eh-core-nucleus)" className="rx-core-pulse" />
      <circle cx="90" cy="90" r="5.5" fill="var(--rx-core-center)" className="rx-core-pinpoint" />
      <circle cx="90" cy="90" r="2.6" fill="#FFFFFF" fillOpacity="0.96" />
    </svg>
  );
});

export const HudCategorySchematic = memo(function HudCategorySchematic({ categoryId }) {
  switch (categoryId) {
    case 'schedule':
      return (
        <svg className="rx-schematic-svg" viewBox="0 0 180 180" fill="none" aria-hidden="true">
          {/* Rotating date indicator ring */}
          <g className="rx-sch-spin-slow">
            <circle cx="90" cy="90" r="72" stroke="var(--eh-accent)" strokeOpacity="0.28" strokeWidth="1.2" strokeDasharray="8 6" />
            <circle cx="90" cy="18" r="3.5" fill="var(--eh-energy)" />
            <circle cx="162" cy="90" r="2.2" fill="var(--eh-accent)" />
          </g>
          {/* Mechanical calendar chassis */}
          <rect x="44" y="48" width="92" height="84" rx="10" stroke="var(--eh-accent)" strokeWidth="1.6" fill="var(--rx-sch-fill)" />
          <line x1="44" y1="70" x2="136" y2="70" stroke="var(--eh-accent)" strokeOpacity="0.5" strokeWidth="1.3" />
          <line x1="68" y1="39" x2="68" y2="55" stroke="var(--eh-energy)" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="112" y1="39" x2="112" y2="55" stroke="var(--eh-energy)" strokeWidth="2.4" strokeLinecap="round" />
          {/* Precision grid cells with active pulsing schedule markers */}
          {[0, 1, 2, 3].map((col) =>
            [0, 1, 2].map((row) => {
              const active = (col === 1 && row === 0) || (col === 2 && row === 1) || (col === 0 && row === 2);
              const highlight = col === 2 && row === 1;
              return (
                <rect
                  key={`${col}-${row}`}
                  x={54 + col * 19}
                  y={79 + row * 15}
                  width="13"
                  height="9"
                  rx="2.5"
                  fill={highlight ? 'var(--eh-energy)' : active ? 'var(--eh-accent)' : 'none'}
                  fillOpacity={highlight ? '0.85' : active ? '0.35' : '0'}
                  stroke={active ? 'var(--eh-energy)' : 'var(--eh-accent)'}
                  strokeOpacity={active ? '0.95' : '0.32'}
                  strokeWidth="1.1"
                  className={highlight ? 'rx-sch-pulse' : undefined}
                />
              );
            })
          )}
          {/* Scheduling pointer arc */}
          <path d="M58 59 H122" stroke="var(--eh-energy)" strokeWidth="1.4" strokeDasharray="24 10" strokeLinecap="round" className="rx-sch-dash" />
        </svg>
      );

    case 'equipment':
      return (
        <svg className="rx-schematic-svg" viewBox="0 0 180 180" fill="none" aria-hidden="true">
          <g transform="translate(90 90) scale(1.08) translate(-91.5 -88)">
            {/* Primary 12-tooth spur gear (CW) */}
            <g transform="translate(74 96)">
              <g className="rx-sch-gear-cw">
                <path d={GEAR_MAIN_PATH} stroke="var(--eh-accent)" strokeWidth="1.6" fill="var(--rx-sch-fill)" />
                <circle cx="0" cy="0" r="15" stroke="var(--eh-accent)" strokeOpacity="0.6" strokeWidth="1.3" />
                <circle cx="0" cy="0" r="6" stroke="var(--eh-energy)" strokeWidth="1.8" />
                <line x1="-15" y1="0" x2="-6" y2="0" stroke="var(--eh-accent)" strokeWidth="1.2" />
                <line x1="6" y1="0" x2="15" y2="0" stroke="var(--eh-accent)" strokeWidth="1.2" />
                <line x1="0" y1="-15" x2="0" y2="-6" stroke="var(--eh-accent)" strokeWidth="1.2" />
                <line x1="0" y1="6" x2="0" y2="15" stroke="var(--eh-accent)" strokeWidth="1.2" />
              </g>
            </g>
            {/* Secondary 8-tooth meshed gear (CCW, 1.5x speed) */}
            <g transform="translate(120 68)">
              <g className="rx-sch-gear-ccw">
                <path d={GEAR_SEC_PATH} stroke="var(--eh-energy)" strokeWidth="1.5" fill="var(--rx-sch-fill)" />
                <circle cx="0" cy="0" r="9" stroke="var(--eh-energy)" strokeOpacity="0.7" strokeWidth="1.3" />
                <circle cx="0" cy="0" r="3.5" fill="var(--eh-energy)" />
              </g>
            </g>
            {/* Pinion 6-tooth gear (CW, 2x speed) */}
            <g transform="translate(120 116)">
              <g className="rx-sch-gear-fast">
                <path d={GEAR_SMALL_PATH} stroke="var(--eh-accent)" strokeOpacity="0.85" strokeWidth="1.4" fill="var(--rx-sch-fill)" />
                <circle cx="0" cy="0" r="4.5" stroke="var(--eh-accent)" strokeWidth="1.2" />
              </g>
            </g>
          </g>
        </svg>
      );

    case 'inspections':
      return (
        <svg className="rx-schematic-svg" viewBox="0 0 180 180" fill="none" aria-hidden="true">
          <g transform="translate(0 3)">
            {/* Precision checklist frame */}
            <rect x="48" y="38" width="84" height="104" rx="10" stroke="var(--eh-accent)" strokeWidth="1.6" fill="var(--rx-sch-fill)" />
            <rect x="72" y="32" width="36" height="12" rx="4" stroke="var(--eh-energy)" strokeWidth="1.4" fill="var(--rx-sch-fill)" />
            {/* Checklist lines + animated verification checks */}
            {[0, 1, 2].map((idx) => {
              const y = 66 + idx * 24;
              return (
                <g key={idx}>
                  <rect x="60" y={y - 7} width="14" height="14" rx="3" stroke="var(--eh-accent)" strokeOpacity="0.55" strokeWidth="1.2" />
                  <path
                    d={`M${63} ${y} L${66.5} ${y + 3.5} L${72} ${y - 3.5}`}
                    stroke="var(--eh-energy)"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`rx-sch-check rx-sch-check-${idx}`}
                  />
                  <line x1="82" y1={y - 2} x2="119" y2={y - 2} stroke="var(--eh-accent)" strokeOpacity="0.7" strokeWidth="1.6" strokeLinecap="round" />
                  <line x1="82" y1={y + 4} x2="107" y2={y + 4} stroke="var(--eh-accent)" strokeOpacity="0.32" strokeWidth="1.3" strokeLinecap="round" />
                </g>
              );
            })}
            {/* Precision scanning beam */}
            <g className="rx-sch-scan">
              <rect x="42" y="48" width="96" height="10" fill="var(--eh-energy)" fillOpacity="0.14" rx="2" />
              <line x1="42" y1="53" x2="138" y2="53" stroke="var(--eh-energy)" strokeWidth="1.8" strokeLinecap="round" />
            </g>
          </g>
        </svg>
      );

    case 'faults':
      return (
        <svg className="rx-schematic-svg" viewBox="0 0 180 180" fill="none" aria-hidden="true">
          {/* Oscilloscope reference grid */}
          <line x1="28" y1="90" x2="152" y2="90" stroke="var(--eh-accent)" strokeOpacity="0.22" strokeWidth="1" strokeDasharray="3 4" />
          <line x1="90" y1="42" x2="90" y2="138" stroke="var(--eh-accent)" strokeOpacity="0.18" strokeWidth="1" strokeDasharray="3 4" />
          <rect x="30" y="48" width="120" height="84" rx="10" stroke="var(--eh-accent)" strokeOpacity="0.4" strokeWidth="1.3" fill="var(--rx-sch-fill)" />
          {/* Irregular transient waveform fading as stable wave takes over */}
          <path
            d="M36 90 L48 90 L55 64 L62 118 L70 72 L78 106 L86 84 L96 90 L144 90"
            stroke="var(--eh-accent)"
            strokeOpacity="0.55"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="rx-sch-wave-err"
          />
          {/* Stabilized precision sinusoidal waveform */}
          <path
            d="M36 90 C46 66, 56 66, 66 90 C76 114, 86 114, 96 90 C106 66, 116 66, 126 90 C134 108, 140 100, 144 90"
            stroke="var(--eh-energy)"
            strokeWidth="2.1"
            strokeLinecap="round"
            pathLength="100"
            className="rx-sch-wave-ok"
          />
          {/* Diagnostic terminal nodes */}
          <circle cx="36" cy="90" r="2.8" fill="var(--eh-accent)" />
          <circle cx="144" cy="90" r="2.8" fill="var(--eh-energy)" className="rx-sch-pulse" />
        </svg>
      );

    case 'contacts':
      return (
        <svg className="rx-schematic-svg" viewBox="0 0 180 180" fill="none" aria-hidden="true">
          <g transform="translate(0 4)">
            {/* Interconnected communication topology */}
            <g stroke="var(--eh-accent)" strokeOpacity="0.35" strokeWidth="1.3">
              <line x1="90" y1="90" x2="90" y2="42" />
              <line x1="90" y1="90" x2="136" y2="72" />
              <line x1="90" y1="90" x2="122" y2="130" />
              <line x1="90" y1="90" x2="58" y2="130" />
              <line x1="90" y1="90" x2="44" y2="72" />
              <path d="M90 42 L136 72 L122 130 L58 130 L44 72 Z" strokeOpacity="0.2" strokeDasharray="4 4" />
            </g>
            {/* Traveling signal pulses */}
            <path d="M90 90 L90 42" stroke="var(--eh-energy)" strokeWidth="2" pathLength="40" className="rx-sch-signal" />
            <path d="M90 90 L136 72" stroke="var(--eh-energy)" strokeWidth="2" pathLength="40" className="rx-sch-signal rx-sch-signal-d1" />
            <path d="M90 90 L122 130" stroke="var(--eh-accent)" strokeWidth="2" pathLength="40" className="rx-sch-signal rx-sch-signal-d2" />
            <path d="M90 90 L58 130" stroke="var(--eh-energy)" strokeWidth="2" pathLength="40" className="rx-sch-signal rx-sch-signal-d1" />
            <path d="M90 90 L44 72" stroke="var(--eh-accent)" strokeWidth="2" pathLength="40" className="rx-sch-signal rx-sch-signal-d2" />
            {/* Peripheral nodes */}
            {[
              [90, 42],
              [136, 72],
              [122, 130],
              [58, 130],
              [44, 72],
            ].map(([cx, cy], idx) => (
              <g key={idx}>
                <circle cx={cx} cy={cy} r="7" fill="var(--rx-sch-fill)" stroke="var(--eh-accent)" strokeWidth="1.5" />
                <circle cx={cx} cy={cy} r="2.6" fill="var(--eh-energy)" />
              </g>
            ))}
            {/* Central dispatch node */}
            <circle cx="90" cy="90" r="14" fill="var(--rx-sch-fill)" stroke="var(--eh-energy)" strokeWidth="1.8" />
            <circle cx="90" cy="90" r="5" fill="var(--eh-energy)" className="rx-sch-pulse" />
          </g>
        </svg>
      );

    case 'documents':
      return (
        <svg className="rx-schematic-svg" viewBox="0 0 180 180" fill="none" aria-hidden="true">
          <g transform="translate(1 0)">
            {/* Back blueprint sheet unfolding */}
            <g className="rx-sch-sheet-back">
              <rect x="44" y="44" width="76" height="96" rx="8" stroke="var(--eh-accent)" strokeOpacity="0.45" strokeWidth="1.3" fill="var(--rx-sch-fill)" />
            </g>
            {/* Mid blueprint sheet */}
            <g className="rx-sch-sheet-mid">
              <rect x="52" y="40" width="76" height="96" rx="8" stroke="var(--eh-accent)" strokeOpacity="0.72" strokeWidth="1.4" fill="var(--rx-sch-fill)" />
            </g>
            {/* Front engineering drawing sheet */}
            <g className="rx-sch-sheet-front">
              <path
                d="M60 36 H112 L134 58 V136 C134 140.4 130.4 144 126 144 H60 C55.6 144 52 140.4 52 136 V44 C52 39.6 55.6 36 60 36 Z"
                stroke="var(--eh-energy)"
                strokeWidth="1.6"
                fill="var(--rx-sch-fill)"
              />
              <path d="M112 36 V58 H134" stroke="var(--eh-energy)" strokeWidth="1.4" strokeLinejoin="round" />
              {/* Technical blueprint sketch lines */}
              <circle cx="84" cy="82" r="16" stroke="var(--eh-accent)" strokeOpacity="0.85" strokeWidth="1.3" strokeDasharray="6 3" />
              <circle cx="84" cy="82" r="6" stroke="var(--eh-energy)" strokeWidth="1.3" />
              <line x1="62" y1="82" x2="106" y2="82" stroke="var(--eh-accent)" strokeOpacity="0.45" strokeWidth="1" />
              <line x1="84" y1="60" x2="84" y2="104" stroke="var(--eh-accent)" strokeOpacity="0.45" strokeWidth="1" />
              <line x1="64" y1="114" x2="120" y2="114" stroke="var(--eh-accent)" strokeOpacity="0.6" strokeWidth="1.4" strokeLinecap="round" />
              <line x1="64" y1="124" x2="104" y2="124" stroke="var(--eh-accent)" strokeOpacity="0.35" strokeWidth="1.3" strokeLinecap="round" />
            </g>
          </g>
        </svg>
      );

    default:
      return null;
  }
});

export const CardBlueprintBg = memo(function CardBlueprintBg({ categoryId }) {
  switch (categoryId) {
    case 'schedule':
      return (
        <svg className="rx-card-bp" viewBox="0 0 220 120" fill="none" aria-hidden="true">
          <circle cx="48" cy="64" r="42" stroke="currentColor" strokeWidth="1" strokeDasharray="5 4" />
          <circle cx="48" cy="64" r="28" stroke="currentColor" strokeWidth="1" />
          <rect x="28" y="48" width="40" height="32" rx="4" stroke="currentColor" strokeWidth="1" />
          <line x1="28" y1="58" x2="68" y2="58" stroke="currentColor" strokeWidth="1" />
          <line x1="41" y1="58" x2="41" y2="80" stroke="currentColor" strokeWidth="0.9" />
          <line x1="55" y1="58" x2="55" y2="80" stroke="currentColor" strokeWidth="0.9" />
          <line x1="0" y1="64" x2="108" y2="64" stroke="currentColor" strokeWidth="0.7" strokeDasharray="3 5" />
        </svg>
      );

    case 'equipment':
      return (
        <svg className="rx-card-bp" viewBox="0 0 220 120" fill="none" aria-hidden="true">
          <g transform="translate(46 66)">
            <path d={GEAR_MAIN_PATH} stroke="currentColor" strokeWidth="1.1" />
            <circle cx="0" cy="0" r="14" stroke="currentColor" strokeWidth="1" />
          </g>
          <g transform="translate(96 42)">
            <path d={GEAR_SEC_PATH} stroke="currentColor" strokeWidth="1" />
            <circle cx="0" cy="0" r="8" stroke="currentColor" strokeWidth="1" />
          </g>
        </svg>
      );

    case 'inspections':
      return (
        <svg className="rx-card-bp" viewBox="0 0 220 120" fill="none" aria-hidden="true">
          <rect x="20" y="18" width="66" height="86" rx="6" stroke="currentColor" strokeWidth="1.1" />
          <line x1="34" y1="40" x2="74" y2="40" stroke="currentColor" strokeWidth="1" />
          <line x1="34" y1="58" x2="74" y2="58" stroke="currentColor" strokeWidth="1" />
          <line x1="34" y1="76" x2="64" y2="76" stroke="currentColor" strokeWidth="1" />
          <path d="M98 46 L112 60 L138 30" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="114" cy="48" r="26" stroke="currentColor" strokeWidth="0.9" strokeDasharray="4 4" />
        </svg>
      );

    case 'faults':
      return (
        <svg className="rx-card-bp" viewBox="0 0 220 120" fill="none" aria-hidden="true">
          <line x1="8" y1="62" x2="156" y2="62" stroke="currentColor" strokeWidth="0.8" strokeDasharray="4 4" />
          <path
            d="M10 62 L32 62 L42 30 L52 92 L64 44 L76 76 L88 62 C98 44, 108 44, 118 62 C128 80, 138 80, 148 62"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );

    case 'contacts':
      return (
        <svg className="rx-card-bp" viewBox="0 0 220 120" fill="none" aria-hidden="true">
          <line x1="60" y1="60" x2="24" y2="30" stroke="currentColor" strokeWidth="1" />
          <line x1="60" y1="60" x2="104" y2="32" stroke="currentColor" strokeWidth="1" />
          <line x1="60" y1="60" x2="98" y2="94" stroke="currentColor" strokeWidth="1" />
          <line x1="60" y1="60" x2="26" y2="92" stroke="currentColor" strokeWidth="1" />
          <circle cx="60" cy="60" r="14" stroke="currentColor" strokeWidth="1.1" />
          <circle cx="24" cy="30" r="6" stroke="currentColor" strokeWidth="1" />
          <circle cx="104" cy="32" r="6" stroke="currentColor" strokeWidth="1" />
          <circle cx="98" cy="94" r="6" stroke="currentColor" strokeWidth="1" />
          <circle cx="26" cy="92" r="6" stroke="currentColor" strokeWidth="1" />
        </svg>
      );

    case 'documents':
      return (
        <svg className="rx-card-bp" viewBox="0 0 220 120" fill="none" aria-hidden="true">
          <rect x="20" y="24" width="58" height="74" rx="5" stroke="currentColor" strokeWidth="1" strokeDasharray="4 3" />
          <rect x="34" y="16" width="58" height="74" rx="5" stroke="currentColor" strokeWidth="1.1" />
          <circle cx="63" cy="48" r="14" stroke="currentColor" strokeWidth="1" />
          <line x1="46" y1="72" x2="80" y2="72" stroke="currentColor" strokeWidth="1" />
          <line x1="46" y1="80" x2="72" y2="80" stroke="currentColor" strokeWidth="1" />
        </svg>
      );

    default:
      return null;
  }
});

export const CategoryIcon = memo(function CategoryIcon({ categoryId }) {
  switch (categoryId) {
    case 'home':
      return (
        <svg className="rx-cat-svg rx-cat-home" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4.5 12.2 14 4.5l9.5 7.7v10.3a1.8 1.8 0 0 1-1.8 1.8H6.3a1.8 1.8 0 0 1-1.8-1.8V12.2Z" />
          <path d="M11 24.3v-7.5h6v7.5" />
          <circle cx="14" cy="11.5" r="1.4" fill="currentColor" stroke="none" />
        </svg>
      );

    case 'schedule':
      return (
        <svg className="rx-cat-svg rx-cat-schedule" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3.5" y="5.5" width="21" height="19" rx="3.5" />
          <path d="M9 3v4.5M19 3v4.5M3.5 11.5h21" />
          <circle cx="10" cy="16.5" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="14" cy="16.5" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="18" cy="16.5" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="10" cy="20.5" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="14" cy="20.5" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      );

    case 'equipment':
      return (
        <svg className="rx-cat-svg rx-cat-equipment" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="14" cy="14" r="4" />
          <path d="M14 3.5v3M14 21.5v3M3.5 14h3M21.5 14h3M6.6 6.6l2.1 2.1M19.3 19.3l2.1 2.1M21.4 6.6l-2.1 2.1M8.7 19.3l-2.1 2.1" />
          <circle cx="14" cy="14" r="8.2" strokeOpacity="0.45" strokeDasharray="3 3" />
        </svg>
      );

    case 'inspections':
      return (
        <svg className="rx-cat-svg rx-cat-inspections" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="5.5" y="4.5" width="17" height="20" rx="3" />
          <path d="M10.5 4.5V3.5h7v1" />
          <path d="M9.5 13l2.5 2.5 5.5-5.5" />
          <path d="M9.5 19.5h9" />
        </svg>
      );

    case 'faults':
      return (
        <svg className="rx-cat-svg rx-cat-faults" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M15.2 3.5L6.5 15.5h7l-1.2 9L21.5 12.5h-7l.7-9Z" />
        </svg>
      );

    case 'contacts':
      return (
        <svg className="rx-cat-svg rx-cat-contacts" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="11" cy="10" r="3.6" />
          <path d="M4.5 22.5c.8-3.8 3.3-5.5 6.5-5.5s5.7 1.7 6.5 5.5" />
          <circle cx="20" cy="11" r="2.6" />
          <path d="M20 16.5c2.2 0 3.8 1.2 4.4 3.8" />
        </svg>
      );

    case 'documents':
      return (
        <svg className="rx-cat-svg rx-cat-documents" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M16.5 3.5H8.5a2.5 2.5 0 0 0-2.5 2.5v16a2.5 2.5 0 0 0 2.5 2.5h11a2.5 2.5 0 0 0 2.5-2.5V9L16.5 3.5Z" />
          <path d="M16.5 3.5V9H22" />
          <path d="M10 14.5h8M10 18.5h5.5" />
        </svg>
      );

    case 'qr-scan':
      return (
        <svg className="rx-cat-svg rx-cat-qr" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4.5 9V6.3A1.8 1.8 0 0 1 6.3 4.5H9M19 4.5h2.7a1.8 1.8 0 0 1 1.8 1.8V9M23.5 19v2.7a1.8 1.8 0 0 1-1.8 1.8H19M9 23.5H6.3a1.8 1.8 0 0 1-1.8-1.8V19" />
          <rect x="8.5" y="8.5" width="4" height="4" rx="0.8" />
          <rect x="15.5" y="8.5" width="4" height="4" rx="0.8" />
          <rect x="8.5" y="15.5" width="4" height="4" rx="0.8" />
          <path d="M15.5 15.5h4M15.5 19.5h1.5M19.5 18v1.5" />
        </svg>
      );

    default:
      return null;
  }
});
