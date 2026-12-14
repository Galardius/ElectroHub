/**
 * ElectroHub — Admin Lock Gate for Design Tokens Studio
 * Protects token editing, import, and reset behind admin authentication,
 * while displaying a read-only overview of available token categories.
 */
export default function AdminLockGate({
  passcodeInput,
  onPasscodeChange,
  authError,
  authBusy,
  defaultPasscodeActive,
  onUnlock,
  categories,
}) {
  return (
    <div className="eh-dts-gate">
      <p className="eh-dts-subtitle">
        הגישה לעריכה, שמירה, ייבוא ואיפוס של ה-Design Tokens מוגבלת למנהל המערכת בלבד.
      </p>
      <form className="eh-dts-gate-form" onSubmit={onUnlock}>
        <input
          type="password"
          autoComplete="current-password"
          className="eh-dts-input flex-1 min-w-[200px]"
          placeholder="הזן סיסמת מנהל מערכת..."
          aria-label="סיסמת מנהל מערכת"
          value={passcodeInput}
          onChange={(e) => onPasscodeChange(e.target.value)}
        />
        <button type="submit" disabled={authBusy} className="eh-btn-primary">
          {authBusy ? 'מאמת...' : 'פתיחת מצב מנהל'}
        </button>
      </form>
      {authError && (
        <p className="eh-dts-hint eh-dts-auth-error" role="alert">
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
        {categories.map((cat) => (
          <div key={cat.id} className="eh-dts-readonly-chip">
            <span className="eh-dts-readonly-chip-title">{cat.title}</span>
            <span className="eh-dts-readonly-chip-sub">{cat.labelHe}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
