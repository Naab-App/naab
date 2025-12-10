import { Fragment, useEffect, useMemo, useState } from 'react';

import NumberFlow, { type Format } from '@number-flow/react';
import { differenceInSeconds } from 'date-fns';

import { cn } from '@/utils/common';

type SegmentLabel = 'Hours' | 'Minutes' | 'Seconds';

export type CountDownSegment = {
  label: SegmentLabel;
  value: number;
};

interface CountDownProps {
  targetDate: Date;
  className?: string;
  onDisplaySegmentsChange?: (segments: CountDownSegment[]) => void;
}

const TWO_DIGIT_FORMAT: Format = {
  minimumIntegerDigits: 2,
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
  useGrouping: false
};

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

export function CountDown({
  targetDate,
  className,
  onDisplaySegmentsChange
}: CountDownProps) {
  const resolvedTargetDate = useMemo(
    () => targetDate ?? new Date(),
    [targetDate]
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

  const segments = useMemo(
    () => getSegments(secondsLeft),
    [secondsLeft]
  );
  const displaySegments = useMemo(() => {
    const hasHours = segments[0]?.label === 'Hours';
    if (hasHours && segments[0].value <= 0) {
      return segments.filter((segment) => segment.label !== 'Hours');
    }
    return segments;
  }, [segments]);

  useEffect(() => {
    onDisplaySegmentsChange?.(displaySegments);
  }, [displaySegments, onDisplaySegmentsChange]);

  return (
    <div
      className={cn(
        'flex items-center flex-row-reverse font-medium',
        className
      )}
    >
      {displaySegments.map((segment, index) => (
        <Fragment key={segment.label}>
          <NumberFlow value={segment.value} format={TWO_DIGIT_FORMAT} />
          {index < displaySegments.length - 1 && <span>:</span>}
        </Fragment>
      ))}
    </div>
  );
}
