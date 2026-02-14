import { useCallback, useState } from 'react';
import { differenceInHours } from 'date-fns';
import type { CountDownSegment } from '@/components/common/count-down';
import type {
  TodayVisit,
  TodayVisitsSectionHook
} from '@/hooks/pages/_app/dashboard/today-visits-section';

export type VisitHook = ReturnType<typeof useVisit>;

interface UseVisitOptions {
  visit: TodayVisit;
  todayVisits: TodayVisitsSectionHook;
}

export function useVisit(options: UseVisitOptions) {
  const { visit } = options;
  const [isContextMenuOpen, setIsContextMenuOpen] = useState(false);
  const [hasHoursSegment, setHasHoursSegment] = useState(
    () => differenceInHours(visit.startTime, new Date()) > 0
  );

  const handleDisplaySegmentsChange = useCallback(
    (segments: CountDownSegment[]) => {
      const nextHasHours = segments.some(
        (segment) => segment.label === 'Hours'
      );
      setHasHoursSegment((prev) =>
        prev === nextHasHours ? prev : nextHasHours
      );
    },
    []
  );

  const keepHoverState = isContextMenuOpen;

  return {
    isContextMenuOpen,
    setIsContextMenuOpen,
    hasHoursSegment,
    handleDisplaySegmentsChange,
    keepHoverState
  };
}
