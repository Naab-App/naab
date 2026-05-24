import { Fragment } from 'react';
import type { Digits } from 'number-flow/lite';
import { type Format, NumberFlow } from '@/components/ui/number-flow';
import {
  useCountDown,
  type CountDownSegment
} from '@/hooks/common/count-down';
import { cn } from '@/utils/common/cn';

export type { CountDownSegment };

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

const SEGMENT_DIGITS: Record<CountDownSegment['label'], Digits> = {
  Hours: { 0: { max: 9 }, 1: { max: 9 } },
  Minutes: { 0: { max: 9 }, 1: { max: 5 } },
  Seconds: { 0: { max: 9 }, 1: { max: 5 } }
};

export function CountDown(props: CountDownProps) {
  const countDown = useCountDown({
    targetDate: props.targetDate,
    onDisplaySegmentsChange: props.onDisplaySegmentsChange
  });

  return (
    <div
      className={cn(
        'flex items-center font-medium !text-[10px] md:!text-base ltr:flex-row rtl:flex-row-reverse',
        props.className
      )}
    >
      {countDown.displaySegments.map((segment, index) => (
        <Fragment key={segment.label}>
          {index > 0 && <span>:</span>}
          <NumberFlow
            value={segment.value}
            format={TWO_DIGIT_FORMAT}
            trend={-1}
            digits={SEGMENT_DIGITS[segment.label]}
          />
        </Fragment>
      ))}
    </div>
  );
}
