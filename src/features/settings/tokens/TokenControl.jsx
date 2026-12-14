import { useState } from 'react';
import {
  SHADOW_PRESETS,
  hexAndAlphaToRgba,
  parseNumericUnit,
  parseRgbaString,
  sanitizeTokenValue,
} from './designTokens.js';

/**
 * ElectroHub — Individual Design Token Control Renderer
 * Renders specialized inputs for color, color-alpha, length, duration, number,
 * font, weight, easing, and shadow tokens.
 */
export default function TokenControl({ def, value, scopeMode, onChange }) {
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
          onChange={(e) => onChange(e.target.value, true)}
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
            aria-label="בחירת עקומת הנפשה"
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
