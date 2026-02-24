import { Fragment } from 'react';
import NumberFlow, { type Format } from '@number-flow/react';
import type { CountDownSegment } from '@/hooks/common/count-down';
import { useCountDown } from '@/hooks/common/count-down';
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
          <NumberFlow value={segment.value} format={TWO_DIGIT_FORMAT} />
          {index < countDown.displaySegments.length - 1 && <span>:</span>}
        </Fragment>
      ))}
    </div>
  );
}
