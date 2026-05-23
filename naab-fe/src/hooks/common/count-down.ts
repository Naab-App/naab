import { useEffect, useState } from 'react';

type SegmentLabel = 'Hours' | 'Minutes' | 'Seconds';

export interface CountDownSegment {
  label: SegmentLabel;
  value: number;
}

interface CountDownPropsHook {
  targetDate: Date;
  onDisplaySegmentsChange?: (segments: CountDownSegment[]) => void;
}

function secondsLeftUntil(target: Date): number {
  const ms = target.getTime() - Date.now();

  return Number.isFinite(ms) ? Math.max(0, Math.ceil(ms / 1000)) : 0;
}

function displaySegmentsFromSeconds(total: number): CountDownSegment[] {
  const segments: CountDownSegment[] = [
    { label: 'Hours', value: Math.floor(total / 3600) },
    { label: 'Minutes', value: Math.floor((total % 3600) / 60) },
    { label: 'Seconds', value: total % 60 }
  ];

  return segments[0].value > 0 ? segments : segments.slice(1);
}

export function useCountDown(props: CountDownPropsHook) {
  const [secondsLeft, setSecondsLeft] = useState(() =>
    secondsLeftUntil(props.targetDate)
  );

  useEffect(() => {
    const tick = () => {
      const next = secondsLeftUntil(props.targetDate);
      const segments = displaySegmentsFromSeconds(next);
      setSecondsLeft((prev) => (prev === next ? prev : next));
      props.onDisplaySegmentsChange?.(segments);

      return next;
    };

    if (tick() <= 0) return;

    const id = window.setInterval(() => {
      if (tick() <= 0) window.clearInterval(id);
    }, 1000);

    return () => window.clearInterval(id);
  }, [props.targetDate, props.onDisplaySegmentsChange]);

  return { displaySegments: displaySegmentsFromSeconds(secondsLeft) };
}
