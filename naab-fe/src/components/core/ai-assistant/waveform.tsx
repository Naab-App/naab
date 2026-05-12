import { useEffect, useRef, useState } from 'react';
import { cn } from '@/utils/common/cn';

interface WaveformProps {
  /** 0..1 normalized live level. */
  level: number;
  /** Tailwind class name applied to each bar. */
  className?: string;
  /** Number of bars; 12 by default. */
  bars?: number;
  /** Active state colors the bars with the brand primary. */
  active?: boolean;
}

/**
 * Tiny CSS-only animated waveform driven by a single normalized live level.
 * Renders `bars` rectangles whose height is a clamped function of the live
 * `level`, with a per-bar offset so the visualization feels organic.
 *
 * Animation phase is advanced via a `requestAnimationFrame` loop and stored
 * in component state so render stays a pure function of props/state (no
 * `Date.now()` reads at render time).
 */
export function Waveform({
  level,
  className,
  bars = 12,
  active = true
}: WaveformProps) {
  const items = Array.from({ length: bars }, (_, i) => i);
  const [tick, setTick] = useState(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    const start = performance.now();
    const loop = (frameTime: number) => {
      if (cancelled) return;
      setTick(frameTime - start);
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);

    return () => {
      cancelled = true;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div
      className={cn(
        'flex items-end justify-center gap-0.5 h-full w-full',
        className
      )}
      aria-hidden
    >
      {items.map((i) => {
        const phase = (i / bars) * Math.PI * 2;
        const wobble = (Math.sin(tick / 220 + phase) + 1) / 2;
        const heightPct = active
          ? Math.max(8, Math.min(100, level * 100 * (0.5 + 0.7 * wobble) + 6))
          : 12 + Math.sin(tick / 800 + phase) * 4;

        return (
          <span
            key={i}
            className={cn(
              'w-1 rounded-full transition-[height,background-color] duration-100 ease-out',
              active ? 'bg-primary' : 'bg-border-default'
            )}
            style={{ height: `${heightPct}%` }}
          />
        );
      })}
    </div>
  );
}
