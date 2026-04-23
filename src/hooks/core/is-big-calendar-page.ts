import { usePageCapabilitiesStore } from '@/stores/page-capabilities';

export function useIsBigCalendarPage(): boolean {
  return usePageCapabilitiesStore((state) => state.bigCalendarMountCount > 0);
}
