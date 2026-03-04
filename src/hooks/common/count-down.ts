import { useEffect, useMemo, useState } from 'react';
import { differenceInSeconds } from 'date-fns';

type SegmentLabel = 'Hours' | 'Minutes' | 'Seconds';

export interface CountDownSegment {
  label: SegmentLabel;
  value: number;
}

interface UseCountDownOptions {
  targetDate: Date;
  onDisplaySegmentsChange?: (segments: CountDownSegment[]) => void;
}

export type UseCountDownHook = ReturnType<typeof useCountDown>;

const getSecondsLeft = (targetDate: Date) => {
  const diff = differenceInSeconds(targetDate, new Date());
  if (Number.isNaN(diff)) {
    return 0;
  }

  return Math.max(0, diff);
};

const getSegments = (totalSeconds: number): CountDownSegment[] => {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [
    { label: 'Hours', value: hours },
    { label: 'Minutes', value: minutes },
    { label: 'Seconds', value: seconds }
  ];
};

export function useCountDown(options: UseCountDownOptions) {
  const resolvedTargetDate = useMemo(
    () => options.targetDate ?? new Date(),
    [options.targetDate]
  );
  const [secondsLeft, setSecondsLeft] = useState(() =>
    getSecondsLeft(resolvedTargetDate)
  );

  useEffect(() => {
    let intervalId: number | null = null;

    const syncRemaining = () => {
      const seconds = getSecondsLeft(resolvedTargetDate);
      setSecondsLeft((prev) => (prev === seconds ? prev : seconds));

      return seconds;
    };

    const initialSeconds = syncRemaining();

    if (initialSeconds > 0) {
      intervalId = window.setInterval(() => {
        const nextSeconds = syncRemaining();
        if (nextSeconds <= 0 && intervalId) {
          clearInterval(intervalId);
          intervalId = null;
        }
      }, 1000);
    }

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [resolvedTargetDate]);

  const segments = useMemo(() => getSegments(secondsLeft), [secondsLeft]);

  const displaySegments = useMemo(() => {
    const hasHours = segments[0]?.label === 'Hours';
    if (hasHours && segments[0].value <= 0) {
      return segments.filter((segment) => segment.label !== 'Hours');
    }

    return segments;
  }, [segments]);

  const onDisplaySegmentsChange = options.onDisplaySegmentsChange;
  useEffect(() => {
    onDisplaySegmentsChange?.(displaySegments);
  }, [displaySegments, onDisplaySegmentsChange]);

  return {
    displaySegments
  };
}
