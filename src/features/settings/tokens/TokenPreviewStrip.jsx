/**
 * ElectroHub — Live Real-Time Preview Strip for Design Tokens Studio
 * Demonstrates typography, surfaces, floating pill nav, buttons, and semantic colors
 * without any inline styles.
 */
export default function TokenPreviewStrip({ siteMode, onSelectSiteMode }) {
  return (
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
            onClick={() => onSelectSiteMode('light')}
          >
            תצוגה בהירה
          </button>
          <button
            type="button"
            className={`px-3 py-1 rounded-[8px] text-xs font-semibold ${
              siteMode === 'dark' ? 'eh-pill-active' : 'eh-pill-idle'
            }`}
            onClick={() => onSelectSiteMode('dark')}
          >
            תצוגה כהה
          </button>
        </div>
      </div>

      <div className="eh-dts-preview-grid">
        <div className="eh-dts-preview-card">
          <div className="flex items-center justify-between gap-2">
            <span className="eh-dts-preview-title">כרטיס מערכת לדוגמה</span>
            <span className="eh-ltr-token text-xs eh-dts-preview-code">SYS-01</span>
          </div>
          <p className="eh-dts-preview-desc">
            בדיקת טיפוגרפיה, צבעים, מרווחים, עיגול פינות וצללים בזמן אמת.
          </p>
          <div className="eh-divider eh-divider--animated" />
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="eh-btn-primary eh-dts-btn-sm eh-dts-preview-btn">
              פעולה ראשית
            </span>
            <span className="eh-btn-secondary eh-dts-btn-sm eh-dts-preview-btn">
              פעולה משנית
            </span>
          </div>
        </div>

        <div className="eh-dts-preview-card">
          <span className="text-xs font-semibold eh-dts-muted">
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
            <span className="inline-flex items-center gap-1.5 text-xs eh-dts-muted">
              <span className="eh-dts-sem-dot is-monthly" />
              <span className="eh-dts-sem-dot is-quarterly" />
              <span className="eh-dts-sem-dot is-annual" />
              <span className="eh-dts-sem-dot is-external" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
