import { forwardRef } from 'react';
import {
  EditableDateTimeSegment,
  type EditableDateTimeSegmentProps,
  type EditableDateTimeSegmentRef
} from '@/components/common/date-time-input/editable-date-time-segment';

export const TimeSegment = forwardRef<
  EditableDateTimeSegmentRef,
  Omit<EditableDateTimeSegmentProps, 'inputMode' | 'shiftTabBehavior'>
>(function TimeSegment(props, ref) {
  return (
    <EditableDateTimeSegment
      ref={ref}
      inputMode="numeric"
      shiftTabBehavior="previous"
      {...props}
    />
  );
});
