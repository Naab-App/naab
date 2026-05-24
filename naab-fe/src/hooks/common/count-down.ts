import { useEffect, useMemo, useState } from 'react';

type SegmentLabel = 'Hours' | 'Minutes' | 'Seconds';

export interface CountDownSegment {
  label: SegmentLabel;
  value: number;
}

interface CountDownPropsHook {
  targetDate: Date;
  onDisplaySegmentsChange?: (segments: CountDownSegment[]) => void;
}

const getSecondsLeft = (target: Date) =>
  Math.max(0, Math.ceil((target.getTime() - Date.now()) / 1000));

const getSegments = (total: number): CountDownSegment[] => [
  { label: 'Hours', value: Math.floor(total / 3600) },
  { label: 'Minutes', value: Math.floor((total % 3600) / 60) },
  { label: 'Seconds', value: total % 60 }
];

export function getDisplaySegmentsForSecondsLeft(
  secondsLeft: number
): CountDownSegment[] {
  const segments = getSegments(secondsLeft);

  return segments[0].value > 0 ? segments : segments.slice(1);
}

export function getDisplaySegmentsForTarget(targetDate: Date): CountDownSegment[] {
  return getDisplaySegmentsForSecondsLeft(getSecondsLeft(targetDate));
}

export function displaySegmentsIncludeHours(
  segments: CountDownSegment[]
): boolean {
  return segments.some((segment) => segment.label === 'Hours');
}

export function useCountDown(props: CountDownPropsHook) {
  const [secondsLeft, setSecondsLeft] = useState(() =>
    getSecondsLeft(props.targetDate)
  );

  useEffect(() => {
    const tick = () => {
      const seconds = getSecondsLeft(props.targetDate);
      setSecondsLeft((prev) => (prev === seconds ? prev : seconds));

      return seconds > 0;
    };

    if (!tick()) return;

    const id = window.setInterval(() => {
      if (!tick()) window.clearInterval(id);
    }, 1000);

    return () => window.clearInterval(id);
  }, [props.targetDate]);

  const displaySegments = useMemo(
    () => getDisplaySegmentsForSecondsLeft(secondsLeft),
    [secondsLeft]
  );

  useEffect(() => {
    props.onDisplaySegmentsChange?.(displaySegments);
  }, [displaySegments, props.onDisplaySegmentsChange]);

  return { displaySegments };
}
