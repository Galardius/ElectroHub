import { FormIconId } from '../../types/electrohub';

interface EquipmentFormIconProps {
  iconId: FormIconId;
  className?: string;
}

/* Neutral Graphite, Clean Light Grays & ElectroHub Accent Orange (Zero Dark-Blue Tints) */
const GRAPHITE_DARK = '#1f2024';
const GRAPHITE_STROKE = '#2b2d33';
const GRAPHITE_MID = '#70737c';
const GRAY_MUTED = '#9ca0a8';
const GRAY_LIGHT = '#f4f4f6';
const GRAY_MID = '#e4e5e9';
const ACCENT = 'var(--accent, #ff5a00)';
const ACCENT_SOFT = 'rgba(var(--accent-rgb, 255, 90, 0), 0.14)';

/**
 * Minimalist technical vector icons (device-only, zero background stripes or swooshes)
 * matched evenly in viewBox="0 0 180 130" to ElectroHub's Graphite & Racing-Orange theme.
 */
export function EquipmentFormIcon({ iconId, className = 'h-24 w-32' }: EquipmentFormIconProps) {
  switch (iconId) {
    case 'autoclave':
      return (
        <svg viewBox="0 0 180 130" className={className} aria-hidden="true">
          {/* Rear cabinet */}
          <rect x="78" y="24" width="76" height="84" rx="5" fill={GRAY_LIGHT} stroke={GRAPHITE_STROKE} strokeWidth="2.5" />
          {/* Signal mast */}
          <rect x="130" y="6" width="6" height="18" fill={GRAY_MID} stroke={GRAPHITE_STROKE} strokeWidth="2" />
          <rect x="128" y="5" width="10" height="7" rx="2" fill={ACCENT} stroke={GRAPHITE_STROKE} strokeWidth="1.5" />
          {/* Digital display */}
          <rect x="124" y="34" width="22" height="18" rx="3" fill="#ffffff" stroke={GRAPHITE_STROKE} strokeWidth="2" />
          <path d="M 127 46 L 132 41 L 137 44 L 143 38" fill="none" stroke={ACCENT} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="136" y="58" width="8" height="4" rx="1" fill={ACCENT} />
          <rect x="125" y="58" width="8" height="4" rx="1" fill={GRAPHITE_MID} />

          {/* Main autoclave drum */}
          <rect x="22" y="38" width="84" height="76" rx="14" fill="#ffffff" stroke={GRAPHITE_DARK} strokeWidth="3" />
          {/* Twin pressure gauges */}
          <circle cx="52" cy="28" r="8" fill="#ffffff" stroke={GRAPHITE_STROKE} strokeWidth="2.2" />
          <line x1="52" y1="28" x2="56" y2="24" stroke={GRAPHITE_STROKE} strokeWidth="2" strokeLinecap="round" />
          <circle cx="74" cy="28" r="8" fill="#ffffff" stroke={GRAPHITE_STROKE} strokeWidth="2.2" />
          <line x1="74" y1="28" x2="78" y2="25" stroke={ACCENT} strokeWidth="2" strokeLinecap="round" />

          {/* Round door & 3-spoke locking wheel */}
          <circle cx="64" cy="76" r="28" fill={GRAY_LIGHT} stroke={GRAPHITE_DARK} strokeWidth="3.2" />
          <circle cx="64" cy="76" r="21" fill="#ffffff" stroke={GRAY_MUTED} strokeWidth="1.5" />
          <line x1="64" y1="76" x2="64" y2="59" stroke={GRAPHITE_DARK} strokeWidth="3.2" strokeLinecap="round" />
          <line x1="64" y1="76" x2="49" y2="86" stroke={GRAPHITE_DARK} strokeWidth="3.2" strokeLinecap="round" />
          <line x1="64" y1="76" x2="79" y2="86" stroke={GRAPHITE_DARK} strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="64" cy="76" r="7" fill="#ffffff" stroke={GRAPHITE_DARK} strokeWidth="2.2" />
          <path d="M 64 72.5 V 79.5 M 60.5 76 H 67.5" stroke={ACCENT} strokeWidth="2.2" strokeLinecap="round" />

          {/* Feet */}
          <rect x="34" y="114" width="14" height="6" rx="2" fill={GRAPHITE_DARK} />
          <rect x="80" y="114" width="14" height="6" rx="2" fill={GRAPHITE_DARK} />
          <rect x="132" y="108" width="12" height="6" rx="2" fill={GRAPHITE_STROKE} />
        </svg>
      );

    case 'miele':
      return (
        <svg viewBox="0 0 180 130" className={className} aria-hidden="true">
          <rect x="44" y="14" width="92" height="104" rx="6" fill={GRAY_LIGHT} stroke={GRAPHITE_DARK} strokeWidth="2.8" />
          <rect x="44" y="14" width="92" height="24" rx="6" fill={GRAPHITE_DARK} />
          <rect x="52" y="20" width="38" height="12" rx="2" fill={GRAPHITE_STROKE} stroke={GRAPHITE_MID} strokeWidth="1" />
          <text x="71" y="29" textAnchor="middle" fill={ACCENT} fontSize="7" fontWeight="bold" fontFamily="monospace">
            MIELE
          </text>
          <circle cx="105" cy="26" r="3" fill={ACCENT} />
          <circle cx="116" cy="26" r="2.5" fill={GRAY_MUTED} />
          <circle cx="126" cy="26" r="2.5" fill={GRAY_MUTED} />

          <rect x="52" y="44" width="76" height="58" rx="4" fill="#ffffff" stroke={GRAPHITE_STROKE} strokeWidth="2.2" />
          <rect x="61" y="51" width="58" height="36" rx="4" fill={ACCENT_SOFT} stroke={GRAPHITE_STROKE} strokeWidth="2" />
          <line x1="68" y1="68" x2="112" y2="68" stroke={GRAPHITE_STROKE} strokeWidth="2" strokeLinecap="round" />
          <line x1="76" y1="60" x2="76" y2="78" stroke={ACCENT} strokeWidth="2" strokeLinecap="round" />
          <line x1="90" y1="57" x2="90" y2="80" stroke={ACCENT} strokeWidth="2" strokeLinecap="round" />
          <line x1="104" y1="60" x2="104" y2="78" stroke={ACCENT} strokeWidth="2" strokeLinecap="round" />
          <rect x="74" y="92" width="32" height="5" rx="2.5" fill={GRAPHITE_DARK} />
          <rect x="48" y="114" width="84" height="6" rx="2" fill={GRAPHITE_STROKE} />
        </svg>
      );

    case 'lamber':
      return (
        <svg viewBox="0 0 180 130" className={className} aria-hidden="true">
          <rect x="52" y="14" width="76" height="104" rx="6" fill="#ffffff" stroke={GRAPHITE_DARK} strokeWidth="2.8" />
          <rect x="58" y="20" width="64" height="16" rx="3" fill={GRAY_LIGHT} stroke={GRAPHITE_STROKE} strokeWidth="1.5" />
          <circle cx="70" cy="28" r="3.5" fill={ACCENT} />
          <rect x="80" y="25" width="18" height="6" rx="1.5" fill={GRAPHITE_DARK} />
          <circle cx="109" cy="28" r="2.5" fill={GRAPHITE_MID} />

          <rect x="58" y="42" width="64" height="44" rx="4" fill={GRAY_LIGHT} stroke={GRAPHITE_STROKE} strokeWidth="2.2" />
          <path d="M 70 42 L 74 62 H 106 L 110 42" fill="#ffffff" stroke={GRAPHITE_STROKE} strokeWidth="1.8" />
          <rect x="74" y="72" width="32" height="5" rx="2" fill={ACCENT} />

          <rect x="58" y="92" width="64" height="20" rx="2" fill={GRAY_MID} stroke={GRAPHITE_STROKE} strokeWidth="1.5" />
          <rect x="68" y="96" width="14" height="12" rx="1.5" fill="#ffffff" stroke={GRAPHITE_STROKE} strokeWidth="1.3" />
          <line x1="75" y1="96" x2="75" y2="108" stroke={ACCENT} strokeWidth="2" />
          <rect x="56" y="118" width="12" height="5" rx="1.5" fill={GRAPHITE_DARK} />
          <rect x="112" y="118" width="12" height="5" rx="1.5" fill={GRAPHITE_DARK} />
        </svg>
      );

    case 'terminals':
      return (
        <svg viewBox="0 0 180 130" className={className} aria-hidden="true">
          <rect x="122" y="18" width="34" height="92" rx="4" fill={GRAY_LIGHT} stroke={GRAPHITE_DARK} strokeWidth="2.5" />
          <rect x="128" y="26" width="22" height="14" rx="2" fill={GRAPHITE_DARK} />
          <circle cx="135" cy="33" r="2.5" fill={ACCENT} />
          <circle cx="144" cy="33" r="2" fill={GRAY_MUTED} />
          <rect x="114" y="64" width="10" height="16" rx="2" fill={ACCENT} stroke={GRAPHITE_DARK} strokeWidth="1.5" />

          <rect x="30" y="28" width="84" height="74" rx="6" fill="#ffffff" stroke={GRAPHITE_DARK} strokeWidth="2.8" />
          <line x1="72" y1="32" x2="72" y2="98" stroke={GRAPHITE_STROKE} strokeWidth="2" />
          <rect x="37" y="42" width="28" height="22" rx="2" fill={GRAY_LIGHT} stroke={GRAY_MUTED} strokeWidth="1.2" />
          <rect x="79" y="42" width="28" height="22" rx="2" fill={GRAY_LIGHT} stroke={GRAY_MUTED} strokeWidth="1.2" />
          <rect x="64" y="48" width="4" height="16" rx="1.5" fill={ACCENT} />
          <rect x="76" y="48" width="4" height="16" rx="1.5" fill={ACCENT} />
          <path d="M 30 42 H 20 V 72 H 30" fill="none" stroke={GRAPHITE_DARK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="26" y="100" width="92" height="5" rx="2" fill={GRAPHITE_DARK} />
          <circle cx="42" cy="113" r="7" fill={GRAPHITE_STROKE} />
          <circle cx="42" cy="113" r="2.5" fill="#ffffff" />
          <circle cx="102" cy="113" r="7" fill={GRAPHITE_STROKE} />
          <circle cx="102" cy="113" r="2.5" fill="#ffffff" />
        </svg>
      );

    case 'compressors':
      return (
        <svg viewBox="0 0 180 130" className={className} aria-hidden="true">
          <rect x="22" y="64" width="136" height="42" rx="21" fill={GRAY_LIGHT} stroke={GRAPHITE_DARK} strokeWidth="3" />
          <line x1="46" y1="64" x2="46" y2="106" stroke={GRAY_MID} strokeWidth="1.5" />
          <line x1="134" y1="64" x2="134" y2="106" stroke={GRAY_MID} strokeWidth="1.5" />

          <rect x="44" y="48" width="92" height="16" rx="3" fill={GRAPHITE_DARK} />
          <rect x="48" y="24" width="38" height="24" rx="4" fill="#ffffff" stroke={GRAPHITE_STROKE} strokeWidth="2.4" />
          <line x1="56" y1="28" x2="56" y2="44" stroke={GRAY_MUTED} strokeWidth="2" />
          <line x1="63" y1="28" x2="63" y2="44" stroke={GRAY_MUTED} strokeWidth="2" />
          <line x1="70" y1="28" x2="70" y2="44" stroke={GRAY_MUTED} strokeWidth="2" />
          <rect x="94" y="20" width="34" height="28" rx="3" fill={ACCENT_SOFT} stroke={GRAPHITE_DARK} strokeWidth="2.4" />
          <line x1="100" y1="26" x2="122" y2="26" stroke={GRAPHITE_STROKE} strokeWidth="2" />
          <line x1="100" y1="33" x2="122" y2="33" stroke={GRAPHITE_STROKE} strokeWidth="2" />
          <line x1="100" y1="40" x2="122" y2="40" stroke={GRAPHITE_STROKE} strokeWidth="2" />

          <line x1="142" y1="64" x2="142" y2="44" stroke={GRAPHITE_STROKE} strokeWidth="2.5" />
          <circle cx="142" cy="36" r="10" fill="#ffffff" stroke={GRAPHITE_DARK} strokeWidth="2.4" />
          <line x1="142" y1="36" x2="148" y2="31" stroke={ACCENT} strokeWidth="2.2" strokeLinecap="round" />
          <rect x="86" y="8" width="8" height="12" rx="2" fill={ACCENT} stroke={GRAPHITE_STROKE} strokeWidth="1.5" />

          <rect x="40" y="106" width="16" height="9" rx="2" fill={GRAPHITE_DARK} />
          <rect x="124" y="106" width="16" height="9" rx="2" fill={GRAPHITE_DARK} />
        </svg>
      );

    case 'pumps':
      return (
        <svg viewBox="0 0 180 130" className={className} aria-hidden="true">
          <rect x="20" y="106" width="140" height="8" rx="3" fill={GRAPHITE_DARK} />
          <rect x="18" y="76" width="144" height="10" rx="2" fill={GRAY_LIGHT} stroke={GRAPHITE_STROKE} strokeWidth="2" />

          {[56, 124].map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="81" r="17" fill="#ffffff" stroke={GRAPHITE_DARK} strokeWidth="2.6" />
              <circle cx={cx} cy="81" r="8" fill={ACCENT_SOFT} stroke={ACCENT} strokeWidth="2" />
              <rect x={cx - 12} y="30" width="24" height="34" rx="4" fill={GRAY_LIGHT} stroke={GRAPHITE_DARK} strokeWidth="2.4" />
              <line x1={cx - 7} y1="36" x2={cx - 7} y2="58" stroke={GRAY_MUTED} strokeWidth="1.8" />
              <line x1={cx} y1="36" x2={cx} y2="58" stroke={GRAY_MUTED} strokeWidth="1.8" />
              <line x1={cx + 7} y1="36" x2={cx + 7} y2="58" stroke={GRAY_MUTED} strokeWidth="1.8" />
              <rect x={cx + 10} y="38" width="8" height="14" rx="2" fill={ACCENT} stroke={GRAPHITE_STROKE} strokeWidth="1.5" />
              <line x1={cx} y1="30" x2={cx} y2="21" stroke={GRAPHITE_STROKE} strokeWidth="2" />
              <circle cx={cx} cy="16" r="6.5" fill="#ffffff" stroke={GRAPHITE_STROKE} strokeWidth="2" />
              <line x1={cx} y1="16" x2={cx + 3} y2="13" stroke={ACCENT} strokeWidth="1.8" strokeLinecap="round" />
              <rect x={cx - 10} y="98" width="20" height="8" fill={GRAPHITE_STROKE} />
            </g>
          ))}
          <path d="M 80 71 H 100 M 95 67 L 101 71 L 95 75" fill="none" stroke={ACCENT} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'kitchen':
      return (
        <svg viewBox="0 0 180 130" className={className} aria-hidden="true">
          <rect x="40" y="16" width="100" height="88" rx="6" fill={GRAY_LIGHT} stroke={GRAPHITE_DARK} strokeWidth="2.8" />
          <rect x="49" y="25" width="58" height="68" rx="4" fill="#ffffff" stroke={GRAPHITE_STROKE} strokeWidth="2.4" />
          <line x1="56" y1="42" x2="100" y2="42" stroke={GRAY_MUTED} strokeWidth="2" strokeLinecap="round" />
          <line x1="56" y1="59" x2="100" y2="59" stroke={GRAY_MUTED} strokeWidth="2" strokeLinecap="round" />
          <line x1="56" y1="76" x2="100" y2="76" stroke={GRAY_MUTED} strokeWidth="2" strokeLinecap="round" />
          <rect x="98" y="42" width="5" height="34" rx="2" fill={ACCENT} />

          <rect x="113" y="25" width="20" height="68" rx="3" fill={GRAPHITE_DARK} />
          <rect x="116" y="30" width="14" height="10" rx="1.5" fill={ACCENT_SOFT} stroke={ACCENT} strokeWidth="1.2" />
          <circle cx="123" cy="54" r="5" fill="#ffffff" stroke={ACCENT} strokeWidth="2" />
          <circle cx="123" cy="72" r="5" fill="#ffffff" stroke={GRAY_MUTED} strokeWidth="2" />

          <rect x="48" y="104" width="8" height="16" fill={GRAPHITE_DARK} />
          <rect x="124" y="104" width="8" height="16" fill={GRAPHITE_DARK} />
        </svg>
      );

    case 'beds':
      return (
        <svg viewBox="0 0 180 130" className={className} aria-hidden="true">
          <path d="M 24 44 V 90 M 156 54 V 90" stroke={GRAPHITE_DARK} strokeWidth="5" strokeLinecap="round" />
          <path d="M 32 72 L 58 48 L 100 66 H 150" fill="none" stroke={GRAPHITE_DARK} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M 36 66 L 60 44 L 100 61 H 148 V 71 H 32 Z" fill={GRAY_LIGHT} stroke={GRAPHITE_STROKE} strokeWidth="2" />
          <rect x="66" y="48" width="54" height="16" rx="4" fill="none" stroke={ACCENT} strokeWidth="2.5" />
          <line x1="84" y1="48" x2="84" y2="64" stroke={ACCENT} strokeWidth="2" />
          <line x1="102" y1="48" x2="102" y2="64" stroke={ACCENT} strokeWidth="2" />

          <rect x="30" y="76" width="120" height="8" rx="3" fill={GRAPHITE_DARK} />
          <line x1="56" y1="84" x2="124" y2="104" stroke={GRAPHITE_STROKE} strokeWidth="3.5" strokeLinecap="round" />
          <line x1="124" y1="84" x2="56" y2="104" stroke={GRAPHITE_STROKE} strokeWidth="3.5" strokeLinecap="round" />
          <rect x="82" y="88" width="22" height="7" rx="2" fill={ACCENT} />

          <rect x="34" y="104" width="112" height="6" rx="3" fill={GRAPHITE_DARK} />
          <circle cx="42" cy="116" r="6" fill={GRAPHITE_STROKE} />
          <circle cx="138" cy="116" r="6" fill={GRAPHITE_STROKE} />
        </svg>
      );

    case 'lifts':
      return (
        <svg viewBox="0 0 180 130" className={className} aria-hidden="true">
          <rect x="44" y="106" width="96" height="7" rx="3.5" fill={GRAPHITE_DARK} />
          <circle cx="50" cy="118" r="6" fill={GRAPHITE_STROKE} />
          <circle cx="96" cy="118" r="5" fill={GRAPHITE_STROKE} />
          <circle cx="134" cy="118" r="6" fill={GRAPHITE_STROKE} />

          <rect x="46" y="34" width="9" height="74" rx="3" fill={GRAPHITE_STROKE} />
          <rect x="36" y="64" width="14" height="24" rx="2" fill={ACCENT} stroke={GRAPHITE_DARK} strokeWidth="1.8" />
          <path d="M 46 44 H 32 V 54" fill="none" stroke={GRAPHITE_DARK} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

          <path d="M 52 38 L 122 24" stroke={GRAPHITE_DARK} strokeWidth="5.5" strokeLinecap="round" />
          <line x1="55" y1="68" x2="94" y2="31" stroke={GRAPHITE_MID} strokeWidth="4" strokeLinecap="round" />
          <rect x="69" y="45" width="14" height="6" rx="2" transform="rotate(-44 76 48)" fill={ACCENT} />

          <line x1="122" y1="24" x2="122" y2="42" stroke={GRAPHITE_DARK} strokeWidth="2.5" />
          <path d="M 102 42 H 142" stroke={GRAPHITE_DARK} strokeWidth="4" strokeLinecap="round" />
          <path d="M 104 42 V 53 C 104 56 108 56 108 53" fill="none" stroke={ACCENT} strokeWidth="2.4" strokeLinecap="round" />
          <path d="M 140 42 V 53 C 140 56 136 56 136 53" fill="none" stroke={ACCENT} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'schedule':
    default:
      return (
        <svg viewBox="0 0 180 130" className={className} aria-hidden="true">
          <rect x="38" y="22" width="104" height="92" rx="8" fill="#ffffff" stroke={GRAPHITE_DARK} strokeWidth="2.8" />
          <rect x="38" y="22" width="104" height="24" rx="8" fill={GRAPHITE_DARK} />
          <rect x="60" y="12" width="8" height="18" rx="3" fill={ACCENT} stroke={GRAPHITE_DARK} strokeWidth="1.5" />
          <rect x="112" y="12" width="8" height="18" rx="3" fill={ACCENT} stroke={GRAPHITE_DARK} strokeWidth="1.5" />
          {[56, 74, 92].map((y, rIdx) =>
            [52, 74, 96, 118].map((x, cIdx) => (
              <rect
                key={`${x}-${y}`}
                x={x}
                y={y}
                width="14"
                height="11"
                rx="2"
                fill={(rIdx + cIdx) % 3 === 0 ? ACCENT_SOFT : GRAY_LIGHT}
                stroke={(rIdx + cIdx) % 3 === 0 ? ACCENT : '#d4d6dc'}
                strokeWidth="1.4"
              />
            ))
          )}
        </svg>
      );
  }
}
