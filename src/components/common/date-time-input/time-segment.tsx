import * as React from 'react';
import {
  EditableDateTimeSegment,
  type EditableDateTimeSegmentProps,
  type EditableDateTimeSegmentRef
} from '@/components/common/date-time-input/editable-date-time-segment';

type TimeSegmentProps = Omit<
  EditableDateTimeSegmentProps,
  'inputMode' | 'shiftTabBehavior'
>;

export const TimeSegment = React.forwardRef<
  EditableDateTimeSegmentRef,
  TimeSegmentProps
>((props, ref) => (
  <EditableDateTimeSegment
    {...props}
    ref={ref}
    inputMode="numeric"
    shiftTabBehavior="previous"
  />
));

TimeSegment.displayName = 'TimeSegment';
