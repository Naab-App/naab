import type { CalendarView } from '@/@types/common/big-calendar';
import type { BigCalendarResultHook } from '@/@types/common/components/big-calendar/big-calendar-result';

export interface ViewSwitcherProps {
  view: BigCalendarResultHook['view'];
  setView: BigCalendarResultHook['setView'];
  availableViews?: readonly CalendarView[];
}
