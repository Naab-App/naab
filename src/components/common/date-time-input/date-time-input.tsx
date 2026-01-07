import * as React from 'react';

import {
  formatReadableDate,
  formatReadableTime
} from '@/schemas/common/date-time-picker';

import { DateSegment } from './date-segment';
import { TimeSegment } from './time-segment';
import { cn } from '@/utils/common';

interface DateTimeInputProps {
  date: Date;
  hours: number;
  minutes: number;
  onDateInput: (input: string) => boolean;
  onTimeInput: (input: string) => boolean;
  onTimeNext?: () => void;
  dateError?: boolean;
  timeError?: boolean;
  autoFocus?: boolean;
  className?: string;
}

export const DateTimeInput = React.forwardRef<
  { focusTime: () => void },
  DateTimeInputProps
>((props, ref) => {
  const dateDisplay = formatReadableDate(props.date);
  const timeDisplay = formatReadableTime(props.hours, props.minutes);
  const timeSegmentRef = React.useRef<{ focus: () => void }>(null);
  const dateSegmentRef = React.useRef<{ focus: () => void }>(null);

  React.useImperativeHandle(ref, () => ({
    focusTime: () => {
      timeSegmentRef.current?.focus();
    }
  }));

  const handleDateNext = () => {
    timeSegmentRef.current?.focus();
  };

  const handleTimePrev = () => {
    dateSegmentRef.current?.focus();
  };

  const hasError = props.dateError || props.timeError;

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
        <DateSegment
          ref={dateSegmentRef}
          value={dateDisplay}
          onInput={props.onDateInput}
          onNext={handleDateNext}
          autoFocus={props.autoFocus}
          hasError={props.dateError}
          className="flex-1"
        />
        <div className="w-px h-4 bg-border" />
        <TimeSegment
          ref={timeSegmentRef}
          value={timeDisplay}
          onInput={props.onTimeInput}
          onPrev={handleTimePrev}
          onNext={props.onTimeNext}
          hasError={props.timeError}
          className="flex-1"
        />
      </div>
      {hasError && (
        <span className="text-xs text-destructive">
          {props.dateError
            ? 'Invalid date format'
            : props.timeError
              ? 'Invalid time format'
              : ''}
        </span>
      )}
    </div>
  );
});

DateTimeInput.displayName = 'DateTimeInput';
