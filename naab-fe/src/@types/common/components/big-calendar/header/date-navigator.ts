import type { BigCalendarResultHook } from '@/@types/common/components/big-calendar/big-calendar-result';

export interface DateNavigatorProps {
  view: BigCalendarResultHook['view'];
  selectedDate: BigCalendarResultHook['selectedDate'];
  weekStartsOn: BigCalendarResultHook['weekStartsOn'];
  rangeDays: BigCalendarResultHook['rangeDays'];
  setSelectedDate: BigCalendarResultHook['setSelectedDate'];
  goToPrevious: BigCalendarResultHook['goToPrevious'];
  goToNext: BigCalendarResultHook['goToNext'];
}
