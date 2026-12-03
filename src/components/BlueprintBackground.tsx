import { useEffect, useRef } from 'react';
import { ThemeMode } from '../types/electrohub';
import { hexToRgbString } from '../utils/storage';

interface BlueprintBackgroundProps {
  theme: ThemeMode;
  accentColor: string;
  animationsEnabled: boolean;
}

interface CadPulse {
  x: number;
  y: number;
  vx: number;
  vy: number;
  length: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
}

interface CadRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

const GRID_SIZE = 48;
const MAX_AMBIENT_PULSES = 7;
const MAX_TOTAL_PULSES = 14;
const SPAWN_RATE = 0.03;

export function BlueprintBackground({
  theme,
  accentColor,
  animationsEnabled,
}: BlueprintBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDark = theme === 'dark';

  // Clean one-shot border pulse on card/panel click only
  useEffect(() => {
    if (!animationsEnabled) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const target = e.target as HTMLElement | null;
      const surface = target?.closest('.glass-card, .pulse-border-surface') as HTMLElement | null;
      if (!surface) return;
      surface.classList.remove('is-click-pulsing');
      void surface.offsetWidth;
      surface.classList.add('is-click-pulsing');
      window.setTimeout(() => {
        surface.classList.remove('is-click-pulsing');
      }, 420);
    };

    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => window.removeEventListener('pointerdown', handlePointerDown);
  }, [animationsEnabled]);

  // Softened interactive electro-mechanical CAD canvas (transparent over --bg-primary)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const accentRgb = hexToRgbString(accentColor);
    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const shouldAnimate = animationsEnabled && !prefersReducedMotion;

    let width = 0;
    let height = 0;
    let rafId = 0;
    const pulses: CadPulse[] = [];
    const ripples: CadRipple[] = [];
    const mouse = { x: -1000, y: -1000, active: false };

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const pickPulseColor = (): string => {
      const r = Math.random();
      if (r > 0.9) return '#38BDF8'; // subtle telemetry cyan
      if (r > 0.84) return '#F59E0B'; // subtle amber
      return accentColor;
    };

    const spawnPulse = () => {
      const cols = Math.max(1, Math.floor(width / GRID_SIZE));
      const rows = Math.max(1, Math.floor(height / GRID_SIZE));
      const isHorizontal = Math.random() > 0.5;
      const startX = Math.floor(Math.random() * cols) * GRID_SIZE;
      const startY = Math.floor(Math.random() * rows) * GRID_SIZE;
      const speed = 1.5 + Math.random() * 1.2;
      const dir = Math.random() > 0.5 ? 1 : -1;

      pulses.push({
        x: startX,
        y: startY,
        vx: isHorizontal ? speed * dir : 0,
        vy: !isHorizontal ? speed * dir : 0,
        length: 46 + Math.random() * 64,
        color: pickPulseColor(),
        alpha: isDark ? 0.55 : 0.45,
        life: 0,
        maxLife: 160 + Math.random() * 140,
      });
    };

    const spawnClickSurge = (x: number, y: number) => {
      const snappedX = Math.round(x / GRID_SIZE) * GRID_SIZE;
      const snappedY = Math.round(y / GRID_SIZE) * GRID_SIZE;

      ripples.push({
        x: snappedX,
        y: snappedY,
        radius: 4,
        maxRadius: 85,
        alpha: 0.52,
      });

      const dirs = [
        { vx: 2.2, vy: 0 },
        { vx: -2.2, vy: 0 },
        { vx: 0, vy: 2.2 },
        { vx: 0, vy: -2.2 },
      ];
      for (let i = 0; i < dirs.length; i++) {
        if (pulses.length >= MAX_TOTAL_PULSES) break;
        const d = dirs[i];
        pulses.push({
          x: snappedX,
          y: snappedY,
          vx: d.vx,
          vy: d.vy,
          length: 56,
          color: i % 2 === 0 ? accentColor : '#38BDF8',
          alpha: 0.65,
          life: 0,
          maxLife: 115,
        });
      }
    };

    const drawStaticLayers = () => {
      // Transparent canvas so ElectroHub's 12 --bg-primary presets show through cleanly
      ctx.clearRect(0, 0, width, height);

      // 1. Cursor spotlight (only when interactive & active)
      if (shouldAnimate && mouse.active) {
        const spotlight = ctx.createRadialGradient(mouse.x, mouse.y, 0, mouse.x, mouse.y, 240);
        spotlight.addColorStop(0, `rgba(${accentRgb}, ${isDark ? 0.075 : 0.06})`);
        spotlight.addColorStop(0.45, `rgba(${accentRgb}, 0.022)`);
        spotlight.addColorStop(1, `rgba(${accentRgb}, 0)`);
        ctx.fillStyle = spotlight;
        ctx.fillRect(0, 0, width, height);
      }

      // 2. Subtle sub-grid (half spacing)
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.012)' : 'rgba(15, 23, 42, 0.018)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = GRID_SIZE / 2; x <= width; x += GRID_SIZE) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = GRID_SIZE / 2; y <= height; y += GRID_SIZE) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      // 3. Primary CAD grid
      ctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.032)' : 'rgba(15, 23, 42, 0.048)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= width; x += GRID_SIZE) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = 0; y <= height; y += GRID_SIZE) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      // 4. Calibration crosshairs every 96px with smooth cursor proximity interpolation
      const baseAlpha = isDark ? 0.12 : 0.15;
      for (let x = GRID_SIZE; x < width; x += GRID_SIZE * 2) {
        for (let y = GRID_SIZE; y < height; y += GRID_SIZE * 2) {
          const dist = shouldAnimate && mouse.active ? Math.hypot(x - mouse.x, y - mouse.y) : Infinity;
          const t = dist < 160 ? 1 - dist / 160 : 0;
          const alpha = baseAlpha + t * 0.38;
          const arm = 3 + t * 1.4;

          ctx.strokeStyle = `rgba(${accentRgb}, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 1 + t * 0.45;
          ctx.beginPath();
          ctx.moveTo(x - arm, y);
          ctx.lineTo(x + arm, y);
          ctx.moveTo(x, y - arm);
          ctx.lineTo(x, y + arm);
          ctx.stroke();

          if (dist < 85) {
            ctx.fillStyle = `rgba(${accentRgb}, ${(0.35 * t).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(x, y, 1.6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    };

    const drawFrame = () => {
      if (document.hidden && shouldAnimate) {
        rafId = 0;
        return;
      }

      drawStaticLayers();

      if (!shouldAnimate) return;

      // 5. Gentle click surge ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += 2.8;
        r.alpha *= 0.93;

        ctx.save();
        ctx.strokeStyle = `rgba(${accentRgb}, ${r.alpha.toFixed(3)})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        if (r.radius >= r.maxRadius || r.alpha < 0.02) {
          ripples.splice(i, 1);
        }
      }

      // 6. PCB 90-degree electrical pulses
      if (pulses.length < MAX_AMBIENT_PULSES && Math.random() < SPAWN_RATE) {
        spawnPulse();
      }

      for (let i = pulses.length - 1; i >= 0; i--) {
        const p = pulses[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life++;

        // 90-degree PCB turn at grid intersections
        if (
          Math.abs(p.x % GRID_SIZE) < 2.2 &&
          Math.abs(p.y % GRID_SIZE) < 2.2 &&
          Math.random() < 0.08
        ) {
          p.x = Math.round(p.x / GRID_SIZE) * GRID_SIZE;
          p.y = Math.round(p.y / GRID_SIZE) * GRID_SIZE;
          const speed = Math.hypot(p.vx, p.vy);
          if (p.vx !== 0) {
            p.vx = 0;
            p.vy = (Math.random() > 0.5 ? 1 : -1) * speed;
          } else {
            p.vy = 0;
            p.vx = (Math.random() > 0.5 ? 1 : -1) * speed;
          }
        }

        const progress = p.life / p.maxLife;
        const fade =
          progress < 0.15 ? progress / 0.15 : progress > 0.8 ? (1 - progress) / 0.2 : 1;

        const tailX = p.x - (p.vx !== 0 ? Math.sign(p.vx) * p.length : 0);
        const tailY = p.y - (p.vy !== 0 ? Math.sign(p.vy) * p.length : 0);

        const pRgb = hexToRgbString(p.color);
        const grad = ctx.createLinearGradient(tailX, tailY, p.x, p.y);
        grad.addColorStop(0, `rgba(${pRgb}, 0)`);
        grad.addColorStop(1, p.color);

        const currentAlpha = Math.max(0, fade * p.alpha);
        ctx.save();
        ctx.globalAlpha = currentAlpha;
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = isDark ? 7 : 3;

        ctx.beginPath();
        ctx.moveTo(tailX, tailY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();

        // Focused spark head
        ctx.globalAlpha = currentAlpha * 0.85;
        ctx.fillStyle = isDark ? '#FFFFFF' : p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        if (
          p.life >= p.maxLife ||
          p.x < -120 ||
          p.x > width + 120 ||
          p.y < -120 ||
          p.y > height + 120
        ) {
          pulses.splice(i, 1);
        }
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    const handleMouseMove = (e: MouseEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.active = true;
    };

    const handleMouseLeave = () => {
      mouse.active = false;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        mouse.x = e.touches[0].clientX;
        mouse.y = e.touches[0].clientY;
        mouse.active = true;
      }
    };

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target?.closest(
          'button, a, input, select, textarea, label, [role="button"], [role="dialog"], .glass-card, .glass-bar, .glass-panel'
        )
      ) {
        return;
      }
      spawnClickSurge(e.clientX, e.clientY);
    };

    const handleResize = () => {
      resizeCanvas();
      if (!shouldAnimate) drawStaticLayers();
    };

    const handleVisibilityChange = () => {
      if (!shouldAnimate) return;
      if (document.hidden) {
        if (rafId) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else if (!rafId) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    resizeCanvas();
    if (shouldAnimate) {
      for (let i = 0; i < 4; i++) {
        spawnPulse();
      }
      rafId = window.requestAnimationFrame(drawFrame);
      window.addEventListener('mousemove', handleMouseMove, { passive: true });
      window.addEventListener('mouseleave', handleMouseLeave);
      window.addEventListener('touchmove', handleTouchMove, { passive: true });
      window.addEventListener('click', handleClick);
      document.addEventListener('visibilitychange', handleVisibilityChange);
    } else {
      drawStaticLayers();
    }

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (shouldAnimate) {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseleave', handleMouseLeave);
        window.removeEventListener('touchmove', handleTouchMove);
        window.removeEventListener('click', handleClick);
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [isDark, accentColor, animationsEnabled]);

  return (
    <>
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 z-0 overflow-hidden select-none"
      >
        <canvas ref={canvasRef} className="block h-full w-full" />

        {/* Subtle peripheral vignette */}
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{
            background: isDark
              ? 'radial-gradient(circle at center, transparent 48%, rgba(0, 0, 0, 0.34) 100%)'
              : 'radial-gradient(circle at center, transparent 52%, rgba(15, 23, 42, 0.06) 100%)',
          }}
        />
      </div>

      {/* Subtle top ambient accent wash */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-x-0 top-0 z-0 h-[340px] opacity-25"
        style={{
          background:
            'radial-gradient(ellipse 60% 48% at 50% -12%, rgba(var(--accent-rgb), 0.22), transparent 72%)',
        }}
      />
    </>
  );
}
