import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  DESIGN_TOKEN_SCHEMA,
  REACTOR_THEME_PRESETS,
  TOKEN_CATEGORIES,
  TOKEN_MAP,
  applyTokenStateToDom,
  countModifiedTokens,
  createDefaultTokenState,
  exportTokenStateToJson,
  getActiveColorThemeId,
  getEffectiveDefaultValue,
  loadCommittedTokenState,
  mergeWithDefaults,
  parseImportedTokenJson,
  sanitizeTokenValue,
  saveTokenState,
} from './designTokens.js';
import {
  changeAdminPasscode,
  isAdminUnlocked,
  isUsingDefaultPasscode,
  lockAdminSession,
  verifyAndUnlockAdmin,
} from './adminAuth.js';
import AdminLockGate from './AdminLockGate.jsx';
import TokenControl from './TokenControl.jsx';
import TokenPreviewStrip from './TokenPreviewStrip.jsx';
import ThemeMatrixPanel from './ThemeMatrixPanel.jsx';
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

export default function DesignTokensStudio() {
  const [activeColorTheme, setActiveColorTheme] = useState(getActiveColorThemeId);
  const [siteMode, setSiteMode] = useState(getCurrentThemeMode);
  const [committedState, setCommittedState] = useState(() =>
    loadCommittedTokenState(getActiveColorThemeId())
  );
  const [draftState, setDraftState] = useState(() =>
    loadCommittedTokenState(getActiveColorThemeId())
  );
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

  const isDirty = useMemo(
    () => !statesEqual(draftState, committedState),
    [draftState, committedState]
  );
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

  const modifiedByCategory = useMemo(() => {
    const counts = Object.fromEntries(TOKEN_CATEGORIES.map((c) => [c.id, 0]));
    for (const def of DESIGN_TOKEN_SCHEMA) {
      if (def.scoped === 'global') {
        if (draftState.global[def.id] !== def.defaultValue) {
          counts[def.category] = (counts[def.category] || 0) + 1;
        }
      } else {
        const lightChanged =
          draftState.light[def.id] !== getEffectiveDefaultValue(def.id, 'light', activeColorTheme);
        const darkChanged =
          draftState.dark[def.id] !== getEffectiveDefaultValue(def.id, 'dark', activeColorTheme);
        if (lightChanged || darkChanged) {
          counts[def.category] = (counts[def.category] || 0) + 1;
          counts.themes += (lightChanged ? 1 : 0) + (darkChanged ? 1 : 0);
        }
      }
    }
    return counts;
  }, [draftState, activeColorTheme]);

  const activeCategoryMeta =
    TOKEN_CATEGORIES.find((c) => c.id === activeCategory) || TOKEN_CATEGORIES[0];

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

        {/* Non-Admin Gate vs. Admin Editor */}
        {!isAdmin ? (
          <AdminLockGate
            passcodeInput={passcodeInput}
            onPasscodeChange={(val) => {
              setPasscodeInput(val);
              if (authError) setAuthError('');
            }}
            authError={authError}
            authBusy={authBusy}
            defaultPasscodeActive={defaultPasscodeActive}
            onUnlock={handleAdminUnlock}
            categories={TOKEN_CATEGORIES}
          />
        ) : (
          <>
            {/* Admin Action Toolbar */}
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

            {/* Live Real-Time Preview Strip */}
            <TokenPreviewStrip siteMode={siteMode} onSelectSiteMode={setSiteThemeMode} />

            {/* 9 Category Tabs */}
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

            {/* Active Category Body */}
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
                      <span className="eh-dts-muted">עורך כעת:</span>
                      <span className="eh-dts-badge eh-dts-badge-admin">
                        {siteMode === 'dark' ? 'מצב כהה (Dark)' : 'מצב בהיר (Light)'}
                      </span>
                    </div>
                  )}
              </div>

              {activeCategory === 'themes' ? (
                <ThemeMatrixPanel
                  draftState={draftState}
                  activeColorTheme={activeColorTheme}
                  siteMode={siteMode}
                  themeScopedTokens={themeScopedTokens}
                  onApplyPreset={applyPresetToDraft}
                  onSelectSiteMode={setSiteThemeMode}
                  onResetModeScope={resetModeScope}
                  onResetSingleToken={resetSingleToken}
                  onUpdateTokenValue={updateTokenValue}
                />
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
