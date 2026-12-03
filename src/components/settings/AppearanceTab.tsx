import { RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { FREQUENCY_META } from '../../data/maintenance';
import {
  AppearanceSettings,
  FontSizePreset,
  MaintenanceFrequency,
  MonoFontOption,
  PrimaryFontOption,
  RadiusPreset,
} from '../../types/electrohub';
import {
  DARK_BG_PRESETS,
  DEFAULT_ACCENT_HEX,
  DEFAULT_FREQUENCY_COLORS,
  LIGHT_BG_PRESETS,
  deriveAccentLight,
  isValidHexColor,
} from '../../utils/storage';
import { Button, FormField, FrequencyBadge, SelectInput } from '../ui';

interface AppearanceTabProps {
  appearance: AppearanceSettings;
  onUpdateAppearance: (patch: Partial<AppearanceSettings>) => void;
}

export function AppearanceTab({ appearance, onUpdateAppearance }: AppearanceTabProps) {
  const [hexInput, setHexInput] = useState(appearance.accentColor.toUpperCase());
  const [hexError, setHexError] = useState<string | null>(null);

  useEffect(() => {
    setHexInput(appearance.accentColor.toUpperCase());
    setHexError(null);
  }, [appearance.accentColor]);

  return (
    <div className="space-y-6">
      {/* 1. Accent Color — Full HEX Picker Window + Direct HEX Code Input */}
      <div className="space-y-2.5">
        <label htmlFor="accent-hex-input" className="block text-sm font-bold txt-primary">
          צבע דגש (בחירת HEX מלאה)
        </label>
        <div className="flex flex-wrap items-center gap-2.5">
          <label
            htmlFor="accent-hex-picker"
            className="btn-surface flex h-10 cursor-pointer items-center gap-2 px-3 text-xs font-bold"
            title="פתח חלון לבחירת כל צבע HEX אפשרי"
          >
            <input
              id="accent-hex-picker"
              type="color"
              aria-label="פתח בורר צבעי HEX מלא"
              value={isValidHexColor(hexInput) ? hexInput : appearance.accentColor}
              onChange={(e) => {
                const chosen = e.target.value.toLowerCase();
                setHexInput(chosen.toUpperCase());
                setHexError(null);
                onUpdateAppearance({
                  accentColor: chosen,
                  accentLight: deriveAccentLight(chosen),
                });
              }}
              className="h-6 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
            />
            <span>פתח בורר HEX</span>
          </label>

          <div className="control-radius flex h-10 items-center gap-2.5 border border-theme bg-inner px-3">
            <span
              aria-hidden="true"
              className="h-4 w-4 shrink-0 rounded-full border border-theme"
              style={{
                backgroundColor: isValidHexColor(hexInput) ? hexInput : appearance.accentColor,
              }}
            />
            <input
              id="accent-hex-input"
              type="text"
              dir="ltr"
              maxLength={7}
              value={hexInput}
              onChange={(e) => {
                const raw = e.target.value.trim();
                const normalized = raw && !raw.startsWith('#') ? `#${raw}` : raw;
                setHexInput(normalized.toUpperCase());
                if (isValidHexColor(normalized)) {
                  const lower = normalized.toLowerCase();
                  setHexError(null);
                  onUpdateAppearance({
                    accentColor: lower,
                    accentLight: deriveAccentLight(lower),
                  });
                } else {
                  setHexError('יש להזין קוד HEX תקני בן 6 ספרות (לדוגמה #FF5A00).');
                }
              }}
              placeholder="#FF5A00"
              className="mono-num w-28 bg-transparent text-left text-sm font-bold txt-primary focus:outline-none"
            />
          </div>

          <Button
            variant="surface"
            onClick={() => {
              const def = DEFAULT_ACCENT_HEX;
              setHexInput(def);
              setHexError(null);
              onUpdateAppearance({
                accentColor: def.toLowerCase(),
                accentLight: deriveAccentLight(def),
              });
            }}
            className="h-10"
          >
            <RotateCcw className="h-3.5 w-3.5 txt-accent" />
            <span className="mono-num">{DEFAULT_ACCENT_HEX}</span>
          </Button>
        </div>
        {hexError && (
          <div role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
            {hexError}
          </div>
        )}
      </div>

      {/* 1b. Maintenance Frequency Badge Colors (Rounded-Square Legend & Schedule Table) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold txt-primary">צבעי סוגי טיפולים (לוח ומקרא)</h3>
          <Button
            variant="surface"
            size="sm"
            onClick={() =>
              onUpdateAppearance({
                frequencyColors: { ...DEFAULT_FREQUENCY_COLORS },
              })
            }
          >
            <RotateCcw className="h-3.5 w-3.5 txt-accent" />
            <span>איפוס צבעים</span>
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {(['monthly', 'quarterly', 'annual', 'external'] as MaintenanceFrequency[]).map(
            (freq) => {
              const freqHex =
                appearance.frequencyColors?.[freq] ?? DEFAULT_FREQUENCY_COLORS[freq];
              return (
                <label
                  key={freq}
                  className="control-radius flex cursor-pointer items-center justify-between gap-2 border border-theme bg-inner px-3 py-2.5 transition-colors hover:border-[var(--border-hover)]"
                  title={`החלף צבע לטיפול ${FREQUENCY_META[freq].shortLabel}`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold txt-primary">
                      {FREQUENCY_META[freq].shortLabel}
                    </div>
                    <div className="mono-num mt-0.5 text-[11px] font-semibold txt-muted">
                      {freqHex.toUpperCase()}
                    </div>
                  </div>
                  <div className="relative flex items-center">
                    <FrequencyBadge frequency={freq} variant="square" />
                    <input
                      type="color"
                      aria-label={`בחר צבע עבור ${FREQUENCY_META[freq].shortLabel}`}
                      value={isValidHexColor(freqHex) ? freqHex : DEFAULT_FREQUENCY_COLORS[freq]}
                      onChange={(e) => {
                        const nextColor = e.target.value.toLowerCase();
                        onUpdateAppearance({
                          frequencyColors: {
                            ...(appearance.frequencyColors ?? DEFAULT_FREQUENCY_COLORS),
                            [freq]: nextColor,
                          },
                        });
                      }}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                  </div>
                </label>
              );
            }
          )}
        </div>
      </div>

      {/* 2. Background Shades (6 Dark + 6 Light) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <h3 className="text-sm font-bold txt-primary">גוון רקע (לילה)</h3>
          <div className="grid grid-cols-2 gap-1.5">
            {(Object.keys(DARK_BG_PRESETS) as AppearanceSettings['darkBgPreset'][]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => onUpdateAppearance({ darkBgPreset: k })}
                className={`flex items-center gap-2 px-2.5 py-2 text-xs font-bold cursor-pointer ${
                  appearance.darkBgPreset === k ? 'btn-racing' : 'btn-surface txt-secondary'
                }`}
              >
                <span
                  className="h-3 w-3 shrink-0 rounded-full border border-white/25"
                  style={{ backgroundColor: DARK_BG_PRESETS[k].primary }}
                />
                <span className="truncate">{DARK_BG_PRESETS[k].label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-bold txt-primary">גוון רקע (יום)</h3>
          <div className="grid grid-cols-2 gap-1.5">
            {(Object.keys(LIGHT_BG_PRESETS) as AppearanceSettings['lightBgPreset'][]).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => onUpdateAppearance({ lightBgPreset: k })}
                className={`flex items-center gap-2 px-2.5 py-2 text-xs font-bold cursor-pointer ${
                  appearance.lightBgPreset === k ? 'btn-racing' : 'btn-surface txt-secondary'
                }`}
              >
                <span
                  className="h-3 w-3 shrink-0 rounded-full border border-slate-400/50"
                  style={{ backgroundColor: LIGHT_BG_PRESETS[k].primary }}
                />
                <span className="truncate">{LIGHT_BG_PRESETS[k].label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Typography */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField label="סוג גופן ראשי" htmlFor="primary-font-select">
          <SelectInput
            id="primary-font-select"
            value={appearance.primaryFont}
            onChange={(e) =>
              onUpdateAppearance({ primaryFont: e.target.value as PrimaryFontOption })
            }
          >
            <option value="Heebo">Heebo</option>
            <option value="Assistant">Assistant</option>
            <option value="Rubik">Rubik</option>
          </SelectInput>
        </FormField>

        <FormField label="סוג גופן מונו (מספרים ומק״טים)" htmlFor="mono-font-select">
          <SelectInput
            id="mono-font-select"
            value={appearance.monoFont}
            onChange={(e) => onUpdateAppearance({ monoFont: e.target.value as MonoFontOption })}
            className="mono-num"
          >
            <option value="JetBrains Mono">JetBrains Mono</option>
            <option value="Space Mono">Space Mono</option>
            <option value="Fira Code">Fira Code</option>
          </SelectInput>
        </FormField>
      </div>

      {/* 4. Font Size & 5. Corner Radius */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <h3 className="text-sm font-bold txt-primary">גודל גופן</h3>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                ['sm', 'קטן'],
                ['md', 'רגיל'],
                ['lg', 'גדול'],
              ] as [FontSizePreset, string][]
            ).map(([v, lbl]) => (
              <button
                key={v}
                type="button"
                onClick={() => onUpdateAppearance({ fontSize: v })}
                className={`py-2 text-xs font-bold cursor-pointer ${
                  appearance.fontSize === v ? 'btn-racing' : 'btn-surface txt-secondary'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-bold txt-primary">רדיוס פינות המסגרת</h3>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                ['square', 'מרובע'],
                ['balanced', 'מאוזן'],
                ['rounded', 'עגול'],
              ] as [RadiusPreset, string][]
            ).map(([v, lbl]) => (
              <button
                key={v}
                type="button"
                onClick={() => onUpdateAppearance({ radiusPreset: v })}
                className={`py-2 text-xs font-bold cursor-pointer ${
                  appearance.radiusPreset === v ? 'btn-racing' : 'btn-surface txt-secondary'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
