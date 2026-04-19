import { useBigCalendarPageStore } from '@/stores/big-calendar-page';

export function useIsBigCalendarPage(): boolean {
  return useBigCalendarPageStore((state) => state.mountCount > 0);
}
