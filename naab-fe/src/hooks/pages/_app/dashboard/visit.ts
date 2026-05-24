import { useState } from 'react';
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

  const isDeleteDialogOpenForThisVisit =
    props.todayVisits.deleteVisitDialog.isOpen &&
    props.todayVisits.deleteVisitDialog.events.some(
      (event) => event.id === props.visit.id
    );
  const keepHoverState = isContextMenuOpen || isDeleteDialogOpenForThisVisit;

  return {
    setIsContextMenuOpen,
    keepHoverState
  };
}
