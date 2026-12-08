import { useEffect, useRef, useState } from 'react';
import { IconCheck, IconX } from './MobileIcons.jsx';

/**
 * Full-focus touch signature modal with high-DPI canvas & smooth pointer strokes.
 */
export default function SignatureModal({ open, initialDataUrl = '', onClose, onConfirm }) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef(null);
  const [hasStroke, setHasStroke] = useState(Boolean(initialDataUrl));

  useEffect(() => {
    if (!open) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    const setupCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      canvas.width = Math.max(300, Math.round(rect.width * dpr));
      canvas.height = Math.max(180, Math.round(rect.height * dpr));
      const ctx = canvas.getContext('2d');
      ctx.scale(dpr, dpr);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.lineWidth = 2.6;
      const isDark = document.documentElement.classList.contains('dark');
      ctx.strokeStyle = isDark ? '#F5F6F8' : '#121318';

      if (initialDataUrl) {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, 0, 0, rect.width, rect.height);
          setHasStroke(true);
        };
        img.src = initialDataUrl;
      } else {
        setHasStroke(false);
      }
    };

    const rafId = requestAnimationFrame(setupCanvas);

    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);

    return () => {
      cancelAnimationFrame(rafId);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, initialDataUrl, onClose]);

  if (!open) return null;

  const getPoint = (e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture?.(e.pointerId);
    const pt = getPoint(e);
    drawingRef.current = true;
    lastPtRef.current = pt;

    const ctx = canvas.getContext('2d');
    const isDark = document.documentElement.classList.contains('dark');
    ctx.strokeStyle = isDark ? '#F5F6F8' : '#121318';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineTo(pt.x + 0.01, pt.y + 0.01);
    ctx.stroke();
    setHasStroke(true);
  };

  const handlePointerMove = (e) => {
    if (!drawingRef.current) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const pt = getPoint(e);
    const prev = lastPtRef.current || pt;
    const ctx = canvas.getContext('2d');
    const midX = (prev.x + pt.x) / 2;
    const midY = (prev.y + pt.y) / 2;
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.quadraticCurveTo(prev.x, prev.y, midX, midY);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastPtRef.current = pt;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasStroke(false);
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasStroke) return;
    // Export on a clean dark-ink-on-transparent canvas so it prints crisp on white A4 paper
    const out = document.createElement('canvas');
    out.width = canvas.width;
    out.height = canvas.height;
    const outCtx = out.getContext('2d');
    outCtx.drawImage(canvas, 0, 0);

    // Normalize signature stroke color to dark ink (#121318) for clean print contrast
    const imgData = outCtx.getImageData(0, 0, out.width, out.height);
    const d = imgData.data;
    for (let i = 0; i < d.length; i += 4) {
      if (d[i + 3] > 10) {
        d[i] = 18;
        d[i + 1] = 19;
        d[i + 2] = 24;
      }
    }
    outCtx.putImageData(imgData, 0, 0);
    onConfirm?.(out.toDataURL('image/png'));
  };

  return (
    <div className="eh-mob-sig-overlay no-print" role="dialog" aria-modal="true" aria-label="חתימה דיגיטלית">
      <div className="eh-mob-sig-modal">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-title text-headline-md text-light-on-surface dark:text-dark-on-surface">
              חתימת טכנאי דיגיטלית
            </h2>
            <p className="font-body text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
              חתום באמצעות האצבע בתוך המסגרת
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="סגור" className="eh-mob-icon-btn">
            <IconX className="w-5 h-5" />
          </button>
        </div>

        <div className="eh-mob-sig-pad-wrap">
          <canvas
            ref={canvasRef}
            className="eh-mob-sig-canvas"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          />
          {!hasStroke && (
            <span className="eh-mob-sig-placeholder" aria-hidden="true">
              חתום כאן
            </span>
          )}
          <div className="eh-mob-sig-baseline" aria-hidden="true" />
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={handleClear}
            className="h-11 rounded-[10px] eh-btn-tactile border border-light-outline-variant dark:border-dark-outline-variant font-title text-label-md text-light-on-surface dark:text-dark-on-surface"
          >
            נקה
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-[10px] eh-btn-tactile border border-light-outline-variant dark:border-dark-outline-variant font-title text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            ביטול
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!hasStroke}
            className="h-11 rounded-[10px] eh-pill-active font-title text-label-md inline-flex items-center justify-center gap-1.5 disabled:opacity-40"
          >
            <IconCheck className="w-4 h-4" />
            <span>אשר</span>
          </button>
        </div>
      </div>
    </div>
  );
}
