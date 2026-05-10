import { usePageCapabilitiesStore } from '@/stores/page-capabilities';

export function useIsTablePage(): boolean {
  return usePageCapabilitiesStore((state) => state.dataTableMountCount > 0);
}
