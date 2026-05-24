import { forwardRef, useImperativeHandle, useRef } from 'react';
import {
  type FlexibleParseResult,
  formatReadableDate,
  formatReadableTime
} from '@/schemas/common/date-time-picker';
import { DateSegment } from '@/components/common/date-time-input/date-segment';
import type { EditableDateTimeSegmentRef } from '@/components/common/date-time-input/editable-date-time-segment';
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

export const DateTimeInput = forwardRef<
  { focusTime: () => void; focusDate: () => void },
  DateTimeInputProps
>(function DateTimeInput(props, ref) {
  const timeSegmentRef = useRef<EditableDateTimeSegmentRef>(null);
  const dateSegmentRef = useRef<EditableDateTimeSegmentRef>(null);
  const showDate = props.showDate ?? true;
  const showTime = props.showTime ?? true;

  useImperativeHandle(ref, () => ({
    focusTime: () => timeSegmentRef.current?.focus(),
    focusDate: () => dateSegmentRef.current?.focus()
  }));

  const dateDisplay = props.date ? formatReadableDate(props.date) : '';
  const timeDisplay = formatReadableTime(props.hours, props.minutes);
  const hasError =
    (showDate && props.dateError) || (showTime && props.timeError);

  return (
    <div
      className={cn(
        'flex w-full items-center gap-3 rounded-lg border bg-background-base px-3 py-2 transition-colors duration-150',
        hasError
          ? 'border-destructive focus-within:border-destructive'
          : 'border-border-default hover:border-border-dark focus-within:border-border-dark',
        props.className
      )}
    >
      {showDate && (
        <DateSegment
          ref={dateSegmentRef}
          value={dateDisplay}
          onInput={props.onDateInput}
          onNext={() => {
            if (showTime) timeSegmentRef.current?.focus();
          }}
          onApply={props.onApply}
          autoFocus={props.autoFocus}
          hasError={props.dateError}
          direction={props.direction}
          forceTextStart={props.forceTextStart}
          className="flex-1"
        />
      )}
      {showDate && showTime && <div className="h-4 w-px bg-border" />}
      {showTime && (
        <TimeSegment
          ref={timeSegmentRef}
          value={timeDisplay}
          onInput={props.onTimeInput}
          onPrev={() => {
            if (showDate) dateSegmentRef.current?.focus();
          }}
          onNext={props.onTimeNext}
          onApply={props.onApply}
          hasError={props.timeError}
          autoFocus={!showDate && props.autoFocus}
          direction={props.direction}
          forceTextStart={props.forceTextStart}
          className="flex-1"
        />
      )}
    </div>
  );
});
