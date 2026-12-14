import {
  REACTOR_THEME_PRESETS,
  getEffectiveDefaultValue,
} from './designTokens.js';
import TokenControl from './TokenControl.jsx';

/**
 * ElectroHub — Dual Light/Dark Theme Matrix Panel
 * Provides brand preset loading and side-by-side editing of theme-scoped tokens.
 */
export default function ThemeMatrixPanel({
  draftState,
  activeColorTheme,
  siteMode,
  themeScopedTokens,
  onApplyPreset,
  onSelectSiteMode,
  onResetModeScope,
  onResetSingleToken,
  onUpdateTokenValue,
}) {
  return (
    <div className="flex flex-col gap-4">
      {/* Preset quick loader */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold eh-dts-muted">
          טען פלטת מותג ל-Light &amp; Dark:
        </span>
        {Object.entries(REACTOR_THEME_PRESETS).map(([presetId, preset]) => (
          <button
            key={presetId}
            type="button"
            className="eh-dts-mini-chip"
            onClick={() => onApplyPreset(presetId)}
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Independent Light vs Dark Columns */}
      <div className="eh-dts-themes-grid">
        {['light', 'dark'].map((modeKey) => (
          <div key={modeKey} className="eh-dts-theme-col">
            <div className="eh-dts-theme-col-head">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm">
                  {modeKey === 'light' ? 'מצב בהיר (Light Mode)' : 'מצב כהה (Dark Mode)'}
                </span>
                {siteMode === modeKey && (
                  <span className="eh-dts-badge eh-dts-badge-admin">פעיל כעת</span>
                )}
              </div>
              <div className="flex items-center gap-1.5">
                {siteMode !== modeKey && (
                  <button
                    type="button"
                    className="eh-dts-reset-single"
                    onClick={() => onSelectSiteMode(modeKey)}
                  >
                    הצג
                  </button>
                )}
                <button
                  type="button"
                  className="eh-dts-reset-single"
                  onClick={() => onResetModeScope(modeKey)}
                >
                  איפוס {modeKey === 'light' ? 'בהיר' : 'כהה'}
                </button>
              </div>
            </div>

            {themeScopedTokens.map((def) => {
              const val = draftState[modeKey][def.id];
              const defVal = getEffectiveDefaultValue(def.id, modeKey, activeColorTheme);
              const modified = val !== defVal;
              return (
                <div key={`${modeKey}-${def.id}`} className="eh-dts-theme-row">
                  <div className="eh-dts-token-top">
                    <div className="eh-dts-token-meta">
                      <span className="eh-dts-token-label">{def.label}</span>
                      <span className="eh-dts-token-var">{def.id}</span>
                    </div>
                    {modified && (
                      <button
                        type="button"
                        className="eh-dts-reset-single"
                        onClick={() => onResetSingleToken(def.id, modeKey)}
                      >
                        איפוס
                      </button>
                    )}
                  </div>
                  <TokenControl
                    def={def}
                    value={val}
                    scopeMode={modeKey}
                    onChange={(nextVal, allowIntermediate) =>
                      onUpdateTokenValue(def.id, modeKey, nextVal, allowIntermediate)
                    }
                  />
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
