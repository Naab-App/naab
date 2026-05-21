import { useEffect, useMemo, useState } from 'react';
import { differenceInMilliseconds } from 'date-fns';

type SegmentLabel = 'Hours' | 'Minutes' | 'Seconds';

export interface CountDownSegment {
  label: SegmentLabel;
  value: number;
}

interface CountDownPropsHook {
  targetDate: Date;
  onDisplaySegmentsChange?: (segments: CountDownSegment[]) => void;
}

const getSecondsLeft = (target: Date) => {
  const diff = differenceInMilliseconds(target, new Date());

  return Number.isNaN(diff) ? 0 : Math.max(0, Math.ceil(diff / 1000));
};

const getSegments = (total: number): CountDownSegment[] => [
  { label: 'Hours', value: Math.floor(total / 3600) },
  { label: 'Minutes', value: Math.floor((total % 3600) / 60) },
  { label: 'Seconds', value: total % 60 }
];

export function useCountDown(props: CountDownPropsHook) {
  const target = useMemo(
    () => props.targetDate ?? new Date(),
    [props.targetDate]
  );
  const [secondsLeft, setSecondsLeft] = useState(() => getSecondsLeft(target));

  useEffect(() => {
    const sync = () => {
      const seconds = getSecondsLeft(target);
      setSecondsLeft((prev) => (prev === seconds ? prev : seconds));

      return seconds;
    };
    if (sync() <= 0) return;
    const id = window.setInterval(() => {
      if (sync() <= 0) clearInterval(id);
    }, 1000);

    return () => clearInterval(id);
  }, [target]);

  const displaySegments = useMemo(() => {
    const segments = getSegments(secondsLeft);

    return segments[0].value > 0 ? segments : segments.slice(1);
  }, [secondsLeft]);

  useEffect(() => {
    props.onDisplaySegmentsChange?.(displaySegments);
  }, [displaySegments, props.onDisplaySegmentsChange]);

  return { displaySegments };
}
