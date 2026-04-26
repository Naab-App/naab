import * as React from 'react';
import {
  EditableDateTimeSegment,
  type EditableDateTimeSegmentProps,
  type EditableDateTimeSegmentRef
} from '@/components/common/date-time-input/editable-date-time-segment';

type DateSegmentProps = Omit<
  EditableDateTimeSegmentProps,
  'inputMode' | 'onPrev' | 'shiftTabBehavior'
>;

export const DateSegment = React.forwardRef<
  EditableDateTimeSegmentRef,
  DateSegmentProps
>((props, ref) => (
  <EditableDateTimeSegment
    {...props}
    ref={ref}
    inputMode="text"
    shiftTabBehavior="next"
  />
));

DateSegment.displayName = 'DateSegment';
