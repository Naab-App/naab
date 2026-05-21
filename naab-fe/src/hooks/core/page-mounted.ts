import { usePageCapabilitiesStore } from '@/stores/page-capabilities';

type PageMountCountKey =
  | 'dataTableMountCount'
  | 'bigCalendarMountCount'
  | 'teethDiagramMountCount';

function usePageMounted(key: PageMountCountKey): boolean {
  return usePageCapabilitiesStore((state) => state[key] > 0);
}

export function useIsTablePage(): boolean {
  return usePageMounted('dataTableMountCount');
}

export function useIsBigCalendarPage(): boolean {
  return usePageMounted('bigCalendarMountCount');
}

export function useIsTeethDiagramPage(): boolean {
  return usePageMounted('teethDiagramMountCount');
}
