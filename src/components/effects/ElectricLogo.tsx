import { useCallback, useEffect, useRef, useState } from 'react';

interface ElectricLogoProps {
  onClick?: () => void;
}

const WORD_ELECTRO = 'Electro';
const WORD_HUB = 'Hub';
const TECH_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#/<>[]';

function SharpFadeEnergyBar({ active }: { active: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none relative mt-0.5 flex h-1.5 w-full items-center justify-center select-none"
    >
      {/* Soft depth glow fading cleanly at both edges */}
      <span
        className={`absolute inset-x-0 h-[4px] blur-[4px] transition-all duration-300 ${
          active ? 'scale-x-105 opacity-100' : 'scale-x-100 opacity-65'
        }`}
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(var(--accent-rgb), 0.55) 22%, rgba(var(--accent-rgb), 0.95) 50%, rgba(var(--accent-rgb), 0.55) 78%, transparent 100%)',
        }}
      />
      {/* Razor-sharp laser bar with faded ends and light pulse sweep */}
      <span
        className={`relative h-[2px] w-full overflow-hidden transition-transform duration-300 ${
          active ? 'scale-x-105 brightness-125' : 'scale-x-100'
        }`}
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, var(--accent) 20%, var(--accent-light) 50%, var(--accent) 80%, transparent 100%)',
          maskImage:
            'linear-gradient(90deg, transparent 0%, black 18%, black 82%, transparent 100%)',
          WebkitMaskImage:
            'linear-gradient(90deg, transparent 0%, black 18%, black 82%, transparent 100%)',
        }}
      >
        <span
          className="sharp-bar-sweep absolute inset-y-0 w-1/2"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(255, 255, 255, 0.95) 50%, transparent 100%)',
          }}
        />
      </span>
    </span>
  );
}

/**
 * Improved ElectroHub TopBar wordmark:
 * Play Bold typography, realistic metallic glint on "Hub", sharp fade energy bar
 * centered strictly under "Hub", and technical decrypted-text reveal on mount/click.
 */
export function ElectricLogo({ onClick }: ElectricLogoProps) {
  const [displayElectro, setDisplayElectro] = useState(WORD_ELECTRO);
  const [displayHub, setDisplayHub] = useState(WORD_HUB);
  const [hovered, setHovered] = useState(false);
  const [bursting, setBursting] = useState(false);

  const intervalRef = useRef<number | null>(null);
  const burstTimeoutRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (intervalRef.current !== null) {
      window.clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (burstTimeoutRef.current !== null) {
      window.clearTimeout(burstTimeoutRef.current);
      burstTimeoutRef.current = null;
    }
  }, []);

  const triggerDecrypt = useCallback(() => {
    clearTimers();
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduced) {
      setDisplayElectro(WORD_ELECTRO);
      setDisplayHub(WORD_HUB);
      return;
    }

    let step = 0;
    const total = WORD_ELECTRO.length + WORD_HUB.length;
    setBursting(true);
    burstTimeoutRef.current = window.setTimeout(() => setBursting(false), 550);

    intervalRef.current = window.setInterval(() => {
      setDisplayElectro(
        WORD_ELECTRO.split('')
          .map((ch, idx) =>
            idx < step
              ? ch
              : TECH_CHARS[Math.floor(Math.random() * TECH_CHARS.length)]
          )
          .join('')
      );
      setDisplayHub(
        WORD_HUB.split('')
          .map((ch, idx) =>
            WORD_ELECTRO.length + idx < step
              ? ch
              : TECH_CHARS[Math.floor(Math.random() * TECH_CHARS.length)]
          )
          .join('')
      );

      step += 0.5;
      if (step >= total + 1) {
        if (intervalRef.current !== null) {
          window.clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
        setDisplayElectro(WORD_ELECTRO);
        setDisplayHub(WORD_HUB);
      }
    }, 28);
  }, [clearTimers]);

  useEffect(() => {
    triggerDecrypt();
    return clearTimers;
  }, [triggerDecrypt, clearTimers]);

  return (
    <button
      type="button"
      onClick={() => {
        triggerDecrypt();
        onClick?.();
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      aria-label="ElectroHub — חזרה למסך הבית"
      dir="ltr"
      className="group inline-flex shrink-0 items-start leading-none tracking-wide focus:outline-none"
      style={{ fontFamily: "'Play', var(--font-sans), sans-serif", fontWeight: 700 }}
    >
      <span className="text-[22px] font-bold txt-primary transition-colors duration-300 sm:text-[26px]">
        {displayElectro}
      </span>

      <span className="relative ml-[2px] inline-flex flex-col items-center">
        <span className="hub-metallic-orange text-[22px] font-bold sm:text-[26px]">
          {displayHub}
        </span>
        <SharpFadeEnergyBar active={bursting || hovered} />
      </span>
    </button>
  );
}
