import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DESIGN_TOKEN_SCHEMA,
  REACTOR_THEME_PRESETS,
  SHADOW_PRESETS,
  TOKEN_CATEGORIES,
  TOKEN_MAP,
  applyTokenStateToDom,
  countModifiedTokens,
  createDefaultTokenState,
  exportTokenStateToJson,
  getActiveColorThemeId,
  getEffectiveDefaultValue,
  hexAndAlphaToRgba,
  loadCommittedTokenState,
  mergeWithDefaults,
  parseImportedTokenJson,
  parseNumericUnit,
  parseRgbaString,
  sanitizeTokenValue,
  saveTokenState,
} from '../tokens/designTokens.js';
import {
  changeAdminPasscode,
  isAdminUnlocked,
  isUsingDefaultPasscode,
  lockAdminSession,
  verifyAndUnlockAdmin,
} from '../tokens/adminAuth.js';
import './DesignTokensStudio.css';

function statesEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function getCurrentThemeMode() {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
}

function setSiteThemeMode(mode) {
  if (typeof window !== 'undefined' && typeof window.setThemeMode === 'function') {
    window.setThemeMode(mode);
  } else if (typeof document !== 'undefined') {
    const isDark = mode === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    try {
      window.localStorage.setItem('electrohub_theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage error
    }
    window.dispatchEvent(new CustomEvent('eh-theme-mode-change', { detail: { mode } }));
  }
}

function TokenControl({ def, value, scopeMode, onChange }) {
  const [motionShifted, setMotionShifted] = useState(false);

  if (def.control === 'color') {
    const { hex } = parseRgbaString(value);
    return (
      <div className="eh-dts-control-row">
        <input
          type="color"
          className="eh-dts-color-swatch"
          aria-label={`בחירת צבע עבור ${def.label}`}
          value={hex}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
        />
        <input
          type="text"
          className="eh-dts-input eh-dts-input-mono flex-1 min-w-[120px]"
          aria-label={`ערך צבע עבור ${def.label}`}
          value={value}
          onChange={(e) => {
            const raw = e.target.value;
            onChange(raw, true);
          }}
          onBlur={(e) => {
            const clean = sanitizeTokenValue(def, e.target.value);
            if (clean) onChange(clean);
          }}
        />
      </div>
    );
  }

  if (def.control === 'color-alpha') {
    const { hex, alpha } = parseRgbaString(value);
    return (
      <div className="flex flex-col gap-2">
        <div className="eh-dts-control-row">
          <input
            type="color"
            className="eh-dts-color-swatch"
            aria-label={`בחירת צבע עבור ${def.label}`}
            value={hex}
            onChange={(e) => onChange(hexAndAlphaToRgba(e.target.value, alpha))}
          />
          <input
            type="range"
            className="eh-dts-range"
            aria-label={`שקיפות עבור ${def.label}`}
            min="0"
            max="1"
            step="0.02"
            value={alpha}
            onChange={(e) => onChange(hexAndAlphaToRgba(hex, Number(e.target.value)))}
          />
          <span className="eh-dts-unit-tag">{Math.round(alpha * 100)}%</span>
        </div>
        <input
          type="text"
          className="eh-dts-input eh-dts-input-mono w-full"
          aria-label={`ערך RGBA עבור ${def.label}`}
          value={value}
          onChange={(e) => onChange(e.target.value, true)}
          onBlur={(e) => {
            const clean = sanitizeTokenValue(def, e.target.value);
            if (clean) onChange(clean);
          }}
        />
      </div>
    );
  }

  if (def.control === 'length' || def.control === 'duration') {
    const { num, unit } = parseNumericUnit(value, def.unit || 'px');
    const sliderMax = def.sliderMax ?? def.max ?? 100;
    const clampedSlider = Math.min(sliderMax, Math.max(def.min ?? 0, num));
    const isPillToken = def.id === '--eh-radius-pill';

    return (
      <div className="flex flex-col gap-2">
        <div className="eh-dts-control-row">
          <input
            type="range"
            className="eh-dts-range"
            aria-label={`מחוון עבור ${def.label}`}
            min={def.min ?? 0}
            max={sliderMax}
            step={def.step ?? 1}
            value={clampedSlider}
            onChange={(e) => onChange(`${e.target.value}${def.unit || unit}`)}
          />
          <input
            type="number"
            className="eh-dts-num-input"
            aria-label={`ערך מספרי עבור ${def.label}`}
            min={def.min ?? 0}
            max={def.max ?? 9999}
            step={def.step ?? 1}
            value={num}
            onChange={(e) => {
              const nextNum = e.target.value;
              if (nextNum === '') return;
              onChange(`${nextNum}${def.unit || unit}`);
            }}
          />
          <span className="eh-dts-unit-tag">{def.unit || unit}</span>
        </div>
        {isPillToken && (
          <div className="eh-dts-chip-row">
            <button
              type="button"
              className={`eh-dts-mini-chip${num >= 999 ? ' is-active' : ''}`}
              onClick={() => onChange('9999px')}
            >
              כמוסה מלאה (9999px)
            </button>
            <button
              type="button"
              className={`eh-dts-mini-chip${num === 16 ? ' is-active' : ''}`}
              onClick={() => onChange('16px')}
            >
              מעוגל (16px)
            </button>
            <button
              type="button"
              className={`eh-dts-mini-chip${num === 10 ? ' is-active' : ''}`}
              onClick={() => onChange('10px')}
            >
              טכני (10px)
            </button>
          </div>
        )}
      </div>
    );
  }

  if (def.control === 'number') {
    const num = Number(value);
    const safeNum = Number.isFinite(num) ? num : Number(def.defaultValue) || 1;
    return (
      <div className="eh-dts-control-row">
        <input
          type="range"
          className="eh-dts-range"
          aria-label={`מחוון עבור ${def.label}`}
          min={def.min ?? 0}
          max={def.max ?? 2}
          step={def.step ?? 0.05}
          value={safeNum}
          onChange={(e) => onChange(String(e.target.value))}
        />
        <input
          type="number"
          className="eh-dts-num-input"
          aria-label={`ערך מספרי עבור ${def.label}`}
          min={def.min ?? 0}
          max={def.max ?? 5}
          step={def.step ?? 0.05}
          value={safeNum}
          onChange={(e) => {
            if (e.target.value !== '') onChange(String(e.target.value));
          }}
        />
      </div>
    );
  }

  if (def.control === 'font' || def.control === 'weight') {
    const opts = def.options || [];
    const matched = opts.some((o) => o.value === value);
    return (
      <div className="flex flex-col gap-2">
        <select
          className="eh-dts-select w-full"
          aria-label={`בחירה עבור ${def.label}`}
          value={matched ? value : '__custom__'}
          onChange={(e) => {
            if (e.target.value !== '__custom__') onChange(e.target.value);
          }}
        >
          {opts.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
          {!matched && <option value="__custom__">מותאם אישית</option>}
        </select>
        {def.control === 'font' && (
          <input
            type="text"
            className="eh-dts-input eh-dts-input-mono w-full"
            aria-label={`ערך פונט מותאם עבור ${def.label}`}
            value={value}
            onChange={(e) => onChange(e.target.value, true)}
            onBlur={(e) => {
              const clean = sanitizeTokenValue(def, e.target.value);
              if (clean) onChange(clean);
            }}
          />
        )}
      </div>
    );
  }

  if (def.control === 'easing') {
    const opts = def.options || [];
    const matched = opts.some((o) => o.value === value);
    return (
      <div className="flex flex-col gap-2">
        <div className="eh-dts-control-row">
          <select
            className="eh-dts-select flex-1 min-w-[160px]"
            aria-label={`בחירת עקומת הנפשה`}
            value={matched ? value : '__custom__'}
            onChange={(e) => {
              if (e.target.value !== '__custom__') onChange(e.target.value);
            }}
          >
            {opts.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
            {!matched && <option value="__custom__">עקומה מותאמת</option>}
          </select>
          <button
            type="button"
            className="eh-dts-mini-chip"
            onClick={() => setMotionShifted((s) => !s)}
          >
            בדוק תנועה
          </button>
        </div>
        <div className="eh-dts-motion-track" aria-hidden="true">
          <div className={`eh-dts-motion-dot${motionShifted ? ' is-shifted' : ''}`} />
        </div>
        <input
          type="text"
          className="eh-dts-input eh-dts-input-mono w-full"
          aria-label="ערך cubic-bezier"
          value={value}
          onChange={(e) => onChange(e.target.value, true)}
          onBlur={(e) => {
            const clean = sanitizeTokenValue(def, e.target.value);
            if (clean) onChange(clean);
          }}
        />
      </div>
    );
  }

  if (def.control === 'shadow') {
    const mode = scopeMode === 'light' ? 'light' : 'dark';
    const presets = SHADOW_PRESETS[def.presetKey]?.[mode] || [];
    return (
      <div className="flex flex-col gap-2">
        <div className="eh-dts-chip-row">
          {presets.map((p) => (
            <button
              key={p.label}
              type="button"
              className={`eh-dts-mini-chip${value === p.value ? ' is-active' : ''}`}
              onClick={() => onChange(p.value)}
            >
              {p.label}
            </button>
          ))}
        </div>
        <input
          type="text"
          className="eh-dts-input eh-dts-input-mono w-full"
          aria-label={`ערך צל CSS עבור ${def.label}`}
          value={value}
          onChange={(e) => onChange(e.target.value, true)}
          onBlur={(e) => {
            const clean = sanitizeTokenValue(def, e.target.value);
            if (clean) onChange(clean);
          }}
        />
      </div>
    );
  }

  return (
    <input
      type="text"
      className="eh-dts-input eh-dts-input-mono w-full"
      value={value}
      onChange={(e) => onChange(e.target.value, true)}
    />
  );
}

export default function DesignTokensStudio() {
  const [activeColorTheme, setActiveColorTheme] = useState(getActiveColorThemeId);
  const [siteMode, setSiteMode] = useState(getCurrentThemeMode);
  const [committedState, setCommittedState] = useState(() => loadCommittedTokenState(getActiveColorThemeId()));
  const [draftState, setDraftState] = useState(() => loadCommittedTokenState(getActiveColorThemeId()));
  const [activeCategory, setActiveCategory] = useState('colors');

  // Admin auth state
  const [isAdmin, setIsAdmin] = useState(isAdminUnlocked);
  const [defaultPasscodeActive, setDefaultPasscodeActive] = useState(isUsingDefaultPasscode);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  // Inline UI drawers (zero window.alert / window.confirm)
  const [feedback, setFeedback] = useState(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [importJsonText, setImportJsonText] = useState('');
  const [showChangePassPanel, setShowChangePassPanel] = useState(false);
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');

  const fileInputRef = useRef(null);

  // Sync external Light/Dark & Reactor Theme preset changes
  useEffect(() => {
    const onModeChange = (e) => {
      const nextMode = e?.detail?.mode || getCurrentThemeMode();
      setSiteMode(nextMode);
    };
    const onColorThemeChange = (e) => {
      const nextThemeId = e?.detail?.themeId || getActiveColorThemeId();
      setActiveColorTheme(nextThemeId);
      const reloaded = loadCommittedTokenState(nextThemeId);
      setCommittedState(reloaded);
      setDraftState(reloaded);
      applyTokenStateToDom(reloaded, nextThemeId);
    };

    window.addEventListener('eh-theme-mode-change', onModeChange);
    window.addEventListener('eh-color-theme-change', onColorThemeChange);
    return () => {
      window.removeEventListener('eh-theme-mode-change', onModeChange);
      window.removeEventListener('eh-color-theme-change', onColorThemeChange);
    };
  }, []);

  // Apply live preview of draft tokens immediately whenever draft changes
  useEffect(() => {
    applyTokenStateToDom(draftState, activeColorTheme);
  }, [draftState, activeColorTheme]);

  const isDirty = useMemo(() => !statesEqual(draftState, committedState), [draftState, committedState]);
  const totalCustomized = useMemo(
    () => countModifiedTokens(draftState, activeColorTheme),
    [draftState, activeColorTheme]
  );

  const showToast = useCallback((text, isError = false) => {
    setFeedback({ text, isError });
  }, []);

  const updateTokenValue = useCallback(
    (tokenId, scope, rawValue, allowIntermediate = false) => {
      if (!isAdmin) return;
      const def = TOKEN_MAP[tokenId];
      if (!def) return;
      const sanitized = sanitizeTokenValue(def, rawValue);
      const nextVal = sanitized !== null ? sanitized : allowIntermediate ? rawValue : null;
      if (nextVal === null) return;

      setDraftState((prev) => ({
        ...prev,
        [scope]: {
          ...prev[scope],
          [tokenId]: nextVal,
        },
      }));
    },
    [isAdmin]
  );

  const resetSingleToken = useCallback(
    (tokenId, scope) => {
      if (!isAdmin) return;
      const defVal = getEffectiveDefaultValue(tokenId, scope, activeColorTheme);
      setDraftState((prev) => ({
        ...prev,
        [scope]: {
          ...prev[scope],
          [tokenId]: defVal,
        },
      }));
    },
    [isAdmin, activeColorTheme]
  );

  const resetModeScope = useCallback(
    (mode) => {
      if (!isAdmin) return;
      setDraftState((prev) => {
        const nextBucket = { ...prev[mode] };
        for (const def of DESIGN_TOKEN_SCHEMA) {
          if (def.scoped === 'theme') {
            nextBucket[def.id] = getEffectiveDefaultValue(def.id, mode, activeColorTheme);
          }
        }
        return { ...prev, [mode]: nextBucket };
      });
      showToast(`טוקני מצב ${mode === 'dark' ? 'כהה' : 'בהיר'} אופסו בתצוגה המקדימה (לחץ שמור לקיבוע).`);
    },
    [isAdmin, activeColorTheme, showToast]
  );

  const applyPresetToDraft = useCallback(
    (presetId) => {
      if (!isAdmin) return;
      const preset = REACTOR_THEME_PRESETS[presetId];
      if (!preset) return;
      setDraftState((prev) => ({
        ...prev,
        light: { ...prev.light, ...preset.light },
        dark: { ...prev.dark, ...preset.dark },
      }));
      showToast(`נטענה פלטת "${preset.label}" למצב בהיר וכהה בתצוגה מקדימה.`);
    },
    [isAdmin, showToast]
  );

  const handleSave = () => {
    if (!isAdmin) return;
    // Ensure clean sanitized state before committing
    const cleanState = mergeWithDefaults(draftState, activeColorTheme);
    saveTokenState(cleanState, activeColorTheme);
    setDraftState(cleanState);
    setCommittedState(cleanState);
    setShowResetConfirm(false);
    showToast('כל שינויי ה-Design Tokens נשמרו והוחלו גלובלית באתר.');
  };

  const handleDiscard = () => {
    setDraftState(committedState);
    applyTokenStateToDom(committedState, activeColorTheme);
    setShowResetConfirm(false);
    showToast('השינויים שלא נשמרו בוטלו והממשק חזר לגרסה השמורה.');
  };

  const handleResetAll = () => {
    if (!isAdmin) return;
    const factory = mergeWithDefaults(createDefaultTokenState(), activeColorTheme);
    // Reset accents to active color theme defaults cleanly
    for (const def of DESIGN_TOKEN_SCHEMA) {
      if (def.scoped === 'theme') {
        factory.light[def.id] = getEffectiveDefaultValue(def.id, 'light', activeColorTheme);
        factory.dark[def.id] = getEffectiveDefaultValue(def.id, 'dark', activeColorTheme);
      }
    }
    saveTokenState(factory, activeColorTheme);
    setDraftState(factory);
    setCommittedState(factory);
    setShowResetConfirm(false);
    showToast('כלל ה-Design Tokens אופסו לערכי ברירת המחדל של המערכת.');
  };

  const handleExportDownload = () => {
    const json = exportTokenStateToJson(draftState, activeColorTheme);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'electrohub-design-tokens.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('ערכת הטוקנים יוצאה לקובץ electrohub-design-tokens.json.');
  };

  const handleCopyJson = async () => {
    const json = exportTokenStateToJson(draftState, activeColorTheme);
    try {
      await navigator.clipboard.writeText(json);
      showToast('ה-JSON של ערכת הטוקנים הועתק ללוח.');
    } catch {
      showToast('לא ניתן להעתיק אוטומטית בדפדפן זה — השתמש בכפתור הורדת קובץ JSON.', true);
    }
  };

  const handleImportSubmit = (rawText) => {
    if (!isAdmin) return;
    const res = parseImportedTokenJson(rawText, activeColorTheme);
    if (!res.ok) {
      showToast(res.error, true);
      return;
    }
    setDraftState(res.state);
    setShowImportPanel(false);
    setImportJsonText('');
    showToast(
      `יובאו ${res.appliedCount} טוקנים לתצוגה מקדימה${res.ignoredCount ? ` (${res.ignoredCount} לא מוכרים דולגו)` : ''}. לחץ "שמור שינויים" לקיבוע.`
    );
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      handleImportSubmit(String(reader.result || ''));
    };
    reader.onerror = () => {
      showToast('קריאת קובץ ה-JSON נכשלה.', true);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAdminUnlock = async (e) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError('');
    const result = await verifyAndUnlockAdmin(passcodeInput);
    setAuthBusy(false);
    if (!result.ok) {
      setAuthError(result.error);
      return;
    }
    setIsAdmin(true);
    setPasscodeInput('');
    showToast('מצב מנהל מערכת הופעל. ניתן לערוך ולשמור Design Tokens.');
  };

  const handleAdminLock = () => {
    lockAdminSession();
    setIsAdmin(false);
    setShowChangePassPanel(false);
    setShowImportPanel(false);
    setShowResetConfirm(false);
    // Discard unsaved edits when locking session
    setDraftState(committedState);
    applyTokenStateToDom(committedState, activeColorTheme);
    showToast('מצב מנהל ננעל. עריכת הטוקנים חסומה.');
  };

  const handleChangePasscodeSubmit = async (e) => {
    e.preventDefault();
    const res = await changeAdminPasscode(curPass, newPass);
    if (!res.ok) {
      showToast(res.error, true);
      return;
    }
    setCurPass('');
    setNewPass('');
    setShowChangePassPanel(false);
    setDefaultPasscodeActive(false);
    showToast('סיסמת מנהל המערכת עודכנה בהצלחה.');
  };

  // Count customized tokens per category
  const modifiedByCategory = useMemo(() => {
    const counts = Object.fromEntries(TOKEN_CATEGORIES.map((c) => [c.id, 0]));
    for (const def of DESIGN_TOKEN_SCHEMA) {
      if (def.scoped === 'global') {
        if (draftState.global[def.id] !== def.defaultValue) {
          counts[def.category] = (counts[def.category] || 0) + 1;
        }
      } else {
        const lightChanged = draftState.light[def.id] !== getEffectiveDefaultValue(def.id, 'light', activeColorTheme);
        const darkChanged = draftState.dark[def.id] !== getEffectiveDefaultValue(def.id, 'dark', activeColorTheme);
        if (lightChanged || darkChanged) {
          counts[def.category] = (counts[def.category] || 0) + 1;
          counts.themes += (lightChanged ? 1 : 0) + (darkChanged ? 1 : 0);
        }
      }
    }
    return counts;
  }, [draftState, activeColorTheme]);

  const activeCategoryMeta = TOKEN_CATEGORIES.find((c) => c.id === activeCategory) || TOKEN_CATEGORIES[0];

  const categoryTokens = useMemo(
    () => DESIGN_TOKEN_SCHEMA.filter((t) => t.category === activeCategory),
    [activeCategory]
  );

  const themeScopedTokens = useMemo(
    () => DESIGN_TOKEN_SCHEMA.filter((t) => t.scoped === 'theme'),
    []
  );

  return (
    <section className="eh-dts" aria-label="ניהול Design Tokens">
      <div className="eh-dts-panel">
        {/* Header */}
        <div className="eh-dts-header">
          <div className="eh-dts-header-info">
            <div className="eh-dts-title-row">
              <h2 className="eh-dts-title">ניהול Design Tokens</h2>
              {isAdmin ? (
                <span className="eh-dts-badge eh-dts-badge-admin">מנהל מערכת פעיל</span>
              ) : (
                <span className="eh-dts-badge eh-dts-badge-locked">מנהל מערכת בלבד</span>
              )}
              {isAdmin && isDirty && (
                <span className="eh-dts-badge eh-dts-badge-dirty">שינויים לא שמורים</span>
              )}
              {totalCustomized > 0 && (
                <span className="eh-dts-badge eh-dts-badge-locked">
                  {totalCustomized} מותאמים אישית
                </span>
              )}
            </div>
            <p className="eh-dts-subtitle">
              מקור אמת מרכזי (CSS Custom Properties) לשליטה עצמאית בצבעים, טיפוגרפיה, מרווחים, מידות, פינות, מסגרות, אפקטים, הנפשות וערכות נושא.
            </p>
          </div>
        </div>

        {/* Status Feedback Banner */}
        {feedback && (
          <div className={`eh-dts-status-banner${feedback.isError ? ' is-error' : ''}`} role="status">
            <span>{feedback.text}</span>
            <button
              type="button"
              className="eh-dts-reset-single"
              onClick={() => setFeedback(null)}
            >
              סגור
            </button>
          </div>
        )}

        {/* NON-ADMIN LOCKED GATE */}
        {!isAdmin ? (
          <div className="eh-dts-gate">
            <p className="eh-dts-subtitle">
              הגישה לעריכה, שמירה, ייבוא ואיפוס של ה-Design Tokens מוגבלת למנהל המערכת בלבד.
            </p>
            <form className="eh-dts-gate-form" onSubmit={handleAdminUnlock}>
              <input
                type="password"
                autoComplete="current-password"
                className="eh-dts-input flex-1 min-w-[200px]"
                placeholder="הזן סיסמת מנהל מערכת..."
                aria-label="סיסמת מנהל מערכת"
                value={passcodeInput}
                onChange={(e) => {
                  setPasscodeInput(e.target.value);
                  if (authError) setAuthError('');
                }}
              />
              <button type="submit" disabled={authBusy} className="eh-btn-primary">
                {authBusy ? 'מאמת...' : 'פתיחת מצב מנהל'}
              </button>
            </form>
            {authError && (
              <p className="eh-dts-hint" role="alert" style={{ color: 'var(--eh-external)' }}>
                {authError}
              </p>
            )}
            {defaultPasscodeActive && (
              <p className="eh-dts-hint">
                סיסמת מנהל ראשונית: <code className="eh-ltr-token">barzilai-admin</code> — מומלץ לשנותה מיד לאחר הכניסה.
              </p>
            )}

            {/* Read-Only Category Overview for Non-Admin Users */}
            <div className="eh-dts-readonly-summary" aria-label="סקירת קטגוריות טוקנים (קריאה בלבד)">
              {TOKEN_CATEGORIES.map((cat) => (
                <div key={cat.id} className="eh-dts-readonly-chip">
                  <span className="eh-dts-readonly-chip-title">{cat.title}</span>
                  <span className="eh-dts-readonly-chip-sub">{cat.labelHe}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            {/* ADMIN ACTION TOOLBAR */}
            <div className="eh-dts-toolbar">
              <div className="eh-dts-toolbar-group">
                <button
                  type="button"
                  className="eh-btn-primary eh-dts-btn-sm"
                  disabled={!isDirty}
                  onClick={handleSave}
                >
                  שמור שינויים
                </button>
                <button
                  type="button"
                  className="eh-btn-secondary eh-dts-btn-sm"
                  disabled={!isDirty}
                  onClick={handleDiscard}
                >
                  בטל שינויים
                </button>
                <button
                  type="button"
                  className="eh-btn-secondary eh-dts-btn-sm"
                  onClick={() => setShowResetConfirm((v) => !v)}
                >
                  איפוס כלל הטוקנים
                </button>
              </div>

              <div className="eh-dts-toolbar-group">
                <button
                  type="button"
                  className="eh-btn-secondary eh-dts-btn-sm"
                  onClick={handleExportDownload}
                >
                  ייצוא JSON
                </button>
                <button
                  type="button"
                  className="eh-btn-secondary eh-dts-btn-sm"
                  onClick={handleCopyJson}
                >
                  העתק JSON
                </button>
                <button
                  type="button"
                  className="eh-btn-secondary eh-dts-btn-sm"
                  onClick={() => {
                    setShowImportPanel((v) => !v);
                    setShowChangePassPanel(false);
                    setShowResetConfirm(false);
                  }}
                >
                  ייבוא JSON
                </button>
                <button
                  type="button"
                  className="eh-btn-secondary eh-dts-btn-sm"
                  onClick={() => {
                    setShowChangePassPanel((v) => !v);
                    setShowImportPanel(false);
                    setShowResetConfirm(false);
                  }}
                >
                  שינוי סיסמה
                </button>
                <button
                  type="button"
                  className="eh-btn-secondary eh-dts-btn-sm"
                  onClick={handleAdminLock}
                >
                  נעילת מצב מנהל
                </button>
              </div>
            </div>

            {/* Inline Reset All Confirmation */}
            {showResetConfirm && (
              <div className="eh-dts-inline-drawer" role="region" aria-label="אישור איפוס">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-sm font-medium">
                    האם לאפס את כל ה-Design Tokens (מצב בהיר, מצב כהה וגלובלי) לערכי ברירת המחדל של הפרויקט?
                  </span>
                  <div className="eh-dts-toolbar-group">
                    <button type="button" className="eh-btn-primary eh-dts-btn-sm" onClick={handleResetAll}>
                      אשר איפוס מלא
                    </button>
                    <button
                      type="button"
                      className="eh-btn-secondary eh-dts-btn-sm"
                      onClick={() => setShowResetConfirm(false)}
                    >
                      ביטול
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Inline JSON Import Panel */}
            {showImportPanel && (
              <div className="eh-dts-inline-drawer" role="region" aria-label="ייבוא ערכת טוקנים">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold">ייבוא ערכת Design Tokens (JSON)</span>
                  <div className="eh-dts-toolbar-group">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={handleFileUpload}
                    />
                    <button
                      type="button"
                      className="eh-btn-secondary eh-dts-btn-sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      בחר קובץ JSON
                    </button>
                    <button
                      type="button"
                      className="eh-dts-reset-single"
                      onClick={() => setShowImportPanel(false)}
                    >
                      סגור
                    </button>
                  </div>
                </div>
                <textarea
                  className="eh-dts-textarea"
                  placeholder='הדבק כאן JSON תקין בפורמט { "global": {...}, "light": {...}, "dark": {...} }'
                  value={importJsonText}
                  onChange={(e) => setImportJsonText(e.target.value)}
                />
                <div className="eh-dts-toolbar-group">
                  <button
                    type="button"
                    className="eh-btn-primary eh-dts-btn-sm"
                    disabled={!importJsonText.trim()}
                    onClick={() => handleImportSubmit(importJsonText)}
                  >
                    החל JSON לתצוגה מקדימה
                  </button>
                </div>
              </div>
            )}

            {/* Inline Admin Passcode Change Panel */}
            {showChangePassPanel && (
              <form
                className="eh-dts-inline-drawer"
                onSubmit={handleChangePasscodeSubmit}
                aria-label="שינוי סיסמת מנהל"
              >
                <span className="text-sm font-semibold">עדכון סיסמת מנהל מערכת</span>
                <div className="eh-dts-control-row">
                  <input
                    type="password"
                    className="eh-dts-input min-w-[180px]"
                    placeholder="סיסמה נוכחית"
                    value={curPass}
                    onChange={(e) => setCurPass(e.target.value)}
                    required
                  />
                  <input
                    type="password"
                    className="eh-dts-input min-w-[180px]"
                    placeholder="סיסמה חדשה (לפחות 4 תווים)"
                    value={newPass}
                    onChange={(e) => setNewPass(e.target.value)}
                    minLength={4}
                    required
                  />
                  <button type="submit" className="eh-btn-primary eh-dts-btn-sm">
                    עדכן סיסמה
                  </button>
                  <button
                    type="button"
                    className="eh-btn-secondary eh-dts-btn-sm"
                    onClick={() => setShowChangePassPanel(false)}
                  >
                    ביטול
                  </button>
                </div>
              </form>
            )}

            {/* LIVE REAL-TIME PREVIEW STRIP */}
            <div className="eh-dts-preview">
              <div className="eh-dts-preview-head">
                <span className="eh-dts-preview-label">
                  תצוגה מקדימה בזמן אמת — השינויים מוחלים מיידית על כל האתר
                </span>
                <div className="eh-segmented">
                  <button
                    type="button"
                    className={`px-3 py-1 rounded-[8px] text-xs font-semibold ${
                      siteMode === 'light' ? 'eh-pill-active' : 'eh-pill-idle'
                    }`}
                    onClick={() => setSiteThemeMode('light')}
                  >
                    תצוגה בהירה
                  </button>
                  <button
                    type="button"
                    className={`px-3 py-1 rounded-[8px] text-xs font-semibold ${
                      siteMode === 'dark' ? 'eh-pill-active' : 'eh-pill-idle'
                    }`}
                    onClick={() => setSiteThemeMode('dark')}
                  >
                    תצוגה כהה
                  </button>
                </div>
              </div>

              <div className="eh-dts-preview-grid">
                <div className="eh-dts-preview-card">
                  <div className="flex items-center justify-between gap-2">
                    <span style={{ fontWeight: 'var(--eh-font-weight-bold)', fontSize: 'var(--eh-font-size-section)' }}>
                      כרטיס מערכת לדוגמה
                    </span>
                    <span className="eh-ltr-token text-xs" style={{ color: 'var(--eh-accent)' }}>
                      SYS-01
                    </span>
                  </div>
                  <p
                    style={{
                      margin: 0,
                      fontSize: 'var(--eh-font-size-base)',
                      lineHeight: 'var(--eh-line-height-body)',
                      color: 'var(--eh-text-secondary)',
                    }}
                  >
                    בדיקת טיפוגרפיה, צבעים, מרווחים, עיגול פינות וצללים בזמן אמת.
                  </p>
                  <div className="eh-divider eh-divider--animated" />
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="eh-btn-primary eh-dts-btn-sm" style={{ pointerEvents: 'none' }}>
                      פעולה ראשית
                    </span>
                    <span className="eh-btn-secondary eh-dts-btn-sm" style={{ pointerEvents: 'none' }}>
                      פעולה משנית
                    </span>
                  </div>
                </div>

                <div className="eh-dts-preview-card">
                  <span className="text-xs font-semibold" style={{ color: 'var(--eh-text-secondary)' }}>
                    דוגמת פס ניווט צף וסמנטיקה
                  </span>
                  <div className="eh-dts-preview-pill">
                    <span className="eh-dts-preview-pill-item is-active">בית</span>
                    <span className="eh-dts-preview-pill-item">לוח טיפולים</span>
                    <span className="eh-dts-preview-pill-item">הגדרות</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="eh-badge-accent px-2.5 py-1 rounded-md text-xs font-semibold">הדגשה ראשית</span>
                    <span className="eh-badge-external px-2.5 py-1 rounded-md text-xs font-semibold">משני / אנרגיה</span>
                    <span className="inline-flex items-center gap-1.5 text-xs" style={{ color: 'var(--eh-text-secondary)' }}>
                      <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: 'var(--eh-cal-dot-monthly)' }} />
                      <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: 'var(--eh-cal-dot-quarterly)' }} />
                      <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: 'var(--eh-cal-dot-annual)' }} />
                      <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: 'var(--eh-cal-dot-external)' }} />
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* 9 CATEGORY TABS */}
            <div className="eh-dts-tabs-wrap">
              <div className="eh-dts-tabs" role="tablist" aria-label="קטגוריות Design Tokens">
                {TOKEN_CATEGORIES.map((cat) => {
                  const active = activeCategory === cat.id;
                  const count = modifiedByCategory[cat.id] || 0;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      className={`eh-dts-tab${active ? ' is-active' : ''}`}
                      onClick={() => setActiveCategory(cat.id)}
                    >
                      <span>{cat.title}</span>
                      {count > 0 && <span className="eh-dts-tab-count">{count}</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ACTIVE CATEGORY BODY */}
            <div className="eh-dts-body" role="tabpanel">
              <div className="eh-dts-cat-head">
                <div>
                  <h3 className="eh-dts-cat-title">
                    {activeCategoryMeta.title} — {activeCategoryMeta.labelHe}
                  </h3>
                  <p className="eh-dts-cat-desc">{activeCategoryMeta.description}</p>
                </div>

                {activeCategory !== 'themes' &&
                  categoryTokens.some((t) => t.scoped === 'theme') && (
                    <div className="flex items-center gap-2 text-xs">
                      <span style={{ color: 'var(--eh-text-secondary)' }}>עורך כעת:</span>
                      <span className="eh-dts-badge eh-dts-badge-admin">
                        {siteMode === 'dark' ? 'מצב כהה (Dark)' : 'מצב בהיר (Light)'}
                      </span>
                    </div>
                  )}
              </div>

              {activeCategory === 'themes' ? (
                <div className="flex flex-col gap-4">
                  {/* Preset quick loader */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold" style={{ color: 'var(--eh-text-secondary)' }}>
                      טען פלטת מותג ל-Light &amp; Dark:
                    </span>
                    {Object.entries(REACTOR_THEME_PRESETS).map(([presetId, preset]) => (
                      <button
                        key={presetId}
                        type="button"
                        className="eh-dts-mini-chip"
                        onClick={() => applyPresetToDraft(presetId)}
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
                                onClick={() => setSiteThemeMode(modeKey)}
                              >
                                הצג
                              </button>
                            )}
                            <button
                              type="button"
                              className="eh-dts-reset-single"
                              onClick={() => resetModeScope(modeKey)}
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
                                    onClick={() => resetSingleToken(def.id, modeKey)}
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
                                  updateTokenValue(def.id, modeKey, nextVal, allowIntermediate)
                                }
                              />
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="eh-dts-token-grid">
                  {categoryTokens.map((def) => {
                    const scope = def.scoped === 'global' ? 'global' : siteMode;
                    const val = draftState[scope][def.id];
                    const defVal = getEffectiveDefaultValue(def.id, scope, activeColorTheme);
                    const modified = val !== defVal;

                    return (
                      <div
                        key={def.id}
                        className={`eh-dts-token-card${modified ? ' is-modified' : ''}`}
                      >
                        <div className="eh-dts-token-top">
                          <div className="eh-dts-token-meta">
                            <span className="eh-dts-token-label">{def.label}</span>
                            <span className="eh-dts-token-var">{def.id}</span>
                          </div>
                          {modified && (
                            <button
                              type="button"
                              className="eh-dts-reset-single"
                              onClick={() => resetSingleToken(def.id, scope)}
                            >
                              איפוס
                            </button>
                          )}
                        </div>
                        <p className="eh-dts-token-desc">{def.description}</p>
                        <TokenControl
                          def={def}
                          value={val}
                          scopeMode={siteMode}
                          onChange={(nextVal, allowIntermediate) =>
                            updateTokenValue(def.id, scope, nextVal, allowIntermediate)
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
