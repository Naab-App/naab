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

const getSecondsLeft = (targetDate: Date) => {
  const diff = differenceInMilliseconds(targetDate, new Date());
  if (Number.isNaN(diff)) {
    return 0;
  }

  return Math.max(0, Math.ceil(diff / 1000));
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

export function useCountDown(props: CountDownPropsHook) {
  const resolvedTargetDate = useMemo(
    () => props.targetDate ?? new Date(),
    [props.targetDate]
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

  const onDisplaySegmentsChange = props.onDisplaySegmentsChange;
  useEffect(() => {
    onDisplaySegmentsChange?.(displaySegments);
  }, [displaySegments, onDisplaySegmentsChange]);

  return {
    displaySegments
  };
}
