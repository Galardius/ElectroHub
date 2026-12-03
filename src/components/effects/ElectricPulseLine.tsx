interface ElectricPulseLineProps {
  className?: string;
}

/**
 * React Bits-inspired hairline electric current pulse divider.
 * Uses pure CSS keyframes for smooth GPU-composited motion.
 */
export function ElectricPulseLine({ className = '' }: ElectricPulseLineProps) {
  return (
    <div
      aria-hidden="true"
      className={`relative h-px w-full overflow-hidden bg-[var(--border-subtle)] ${className}`}
    >
      <div className="electric-pulse-beam" />
    </div>
  );
}
