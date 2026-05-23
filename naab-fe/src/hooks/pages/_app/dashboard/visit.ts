import { useCallback, useState } from 'react';
import type { CountDownSegment } from '@/components/common/count-down';
import type {
  TodayVisit,
  TodayVisitsSectionHook
} from '@/hooks/pages/_app/dashboard/today-visits-section';

interface VisitPropsHook {
  visit: TodayVisit;
  todayVisits: TodayVisitsSectionHook;
}

export function useVisit(props: VisitPropsHook) {
  const [isContextMenuOpen, setIsContextMenuOpen] = useState(false);
  const [hasHoursSegment, setHasHoursSegment] = useState(
    () => props.visit.startTime.getTime() - Date.now() >= 3_600_000
  );

  const handleDisplaySegmentsChange = useCallback(
    (segments: CountDownSegment[]) => {
      setHasHoursSegment(segments.some((segment) => segment.label === 'Hours'));
    },
    []
  );

  const deleteDialog = props.todayVisits.deleteVisitDialog;
  const keepHoverState =
    isContextMenuOpen ||
    (deleteDialog.isOpen &&
      deleteDialog.events.some((event) => event.id === props.visit.id));

  return {
    setIsContextMenuOpen,
    hasHoursSegment,
    handleDisplaySegmentsChange,
    keepHoverState
  };
}
