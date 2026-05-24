import * as React from 'react';
import {
  EditableDateTimeSegment,
  type EditableDateTimeSegmentProps,
  type EditableDateTimeSegmentRef
} from '@/components/common/date-time-input/editable-date-time-segment';

export const DateSegment = React.forwardRef<
  EditableDateTimeSegmentRef,
  Omit<EditableDateTimeSegmentProps, 'inputMode' | 'onPrev' | 'shiftTabBehavior'>
>(function DateSegment(props, ref) {
  return (
    <EditableDateTimeSegment
      {...props}
      ref={ref}
      inputMode="text"
      shiftTabBehavior="next"
    />
  );
});
