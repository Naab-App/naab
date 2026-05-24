import { useCallback, useState } from 'react';
import {
  type CountDownSegment,
  displaySegmentsIncludeHours,
  getDisplaySegmentsForTarget
} from '@/hooks/common/count-down';

interface VisitTimeIndicatorPropsHook {
  startTime: Date;
}

export function useVisitTimeIndicator(props: VisitTimeIndicatorPropsHook) {
  const [hasHoursSegment, setHasHoursSegment] = useState(() =>
    displaySegmentsIncludeHours(getDisplaySegmentsForTarget(props.startTime))
  );

  const handleDisplaySegmentsChange = useCallback(
    (segments: CountDownSegment[]) => {
      const nextHasHours = displaySegmentsIncludeHours(segments);
      setHasHoursSegment((prev) =>
        prev === nextHasHours ? prev : nextHasHours
      );
    },
    []
  );

  return {
    hasHoursSegment,
    handleDisplaySegmentsChange
  };
}
