import * as React from 'react';
import {
  type FlexibleParseResult,
  formatReadableDate,
  formatReadableTime
} from '@/schemas/common/date-time-picker';
import { DateSegment } from '@/components/common/date-time-input/date-segment';
import { TimeSegment } from '@/components/common/date-time-input/time-segment';
import { cn } from '@/utils/common/cn';

interface DateTimeInputProps {
  date: Date | null;
  hours: number;
  minutes: number;
  onDateInput: (input: string) => FlexibleParseResult;
  onTimeInput: (input: string) => FlexibleParseResult;
  onApply?: () => void;
  onTimeNext?: () => void;
  dateError?: boolean;
  timeError?: boolean;
  autoFocus?: boolean;
  className?: string;
  showDate?: boolean;
  showTime?: boolean;
  direction?: 'ltr' | 'rtl';
  forceTextStart?: boolean;
}

export const DateTimeInput = React.forwardRef<
  { focusTime: () => void; focusDate: () => void },
  DateTimeInputProps
>((props, ref) => {
  const showDate = props.showDate ?? true;
  const showTime = props.showTime ?? true;
  const onDateInput = props.onDateInput;
  const onTimeInput = props.onTimeInput;
  const onApply = props.onApply;
  const onTimeNext = props.onTimeNext;
  const autoFocus = props.autoFocus;
  const dateError = props.dateError;
  const timeError = props.timeError;

  const dateDisplay = props.date ? formatReadableDate(props.date) : '';
  const timeDisplay = formatReadableTime(props.hours, props.minutes);
  const direction = props.direction;
  const forceTextStart = props.forceTextStart;
  const timeSegmentRef = React.useRef<{ focus: () => void }>(null);
  const dateSegmentRef = React.useRef<{ focus: () => void }>(null);

  React.useImperativeHandle(ref, () => ({
    focusTime: () => {
      timeSegmentRef.current?.focus();
    },
    focusDate: () => {
      dateSegmentRef.current?.focus();
    }
  }));

  const handleDateNext = () => {
    if (showTime) {
      timeSegmentRef.current?.focus();
    }
  };

  const handleTimePrev = () => {
    if (showDate) {
      dateSegmentRef.current?.focus();
    }
  };

  const hasError = (showDate && dateError) || (showTime && timeError);

  return (
    <div className={cn('flex flex-col gap-1 w-full', props.className)}>
      <div
        className={cn(
          'flex items-center gap-3 bg-background-base rounded-lg px-3 py-2 border transition-colors duration-150',
          hasError
            ? 'border-destructive focus-within:border-destructive'
            : 'border-border-default hover:border-border-dark focus-within:border-border-dark'
        )}
      >
        {showDate && (
          <DateSegment
            ref={dateSegmentRef}
            value={dateDisplay}
            onInput={onDateInput}
            onNext={handleDateNext}
            onApply={onApply}
            autoFocus={autoFocus}
            hasError={dateError}
            direction={direction}
            forceTextStart={forceTextStart}
            className="flex-1"
          />
        )}
        {showDate && showTime && <div className="w-px h-4 bg-border" />}
        {showTime && (
          <TimeSegment
            ref={timeSegmentRef}
            value={timeDisplay}
            onInput={onTimeInput}
            onPrev={handleTimePrev}
            onNext={onTimeNext}
            onApply={onApply}
            hasError={timeError}
            autoFocus={!showDate && autoFocus}
            direction={direction}
            forceTextStart={forceTextStart}
            className="flex-1"
          />
        )}
      </div>
    </div>
  );
});

DateTimeInput.displayName = 'DateTimeInput';
