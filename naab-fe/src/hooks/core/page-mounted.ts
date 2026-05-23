import { usePageCapabilitiesStore } from '@/stores/page-capabilities';

export function useIsTablePage(): boolean {
  return usePageCapabilitiesStore((state) => state.dataTableMountCount > 0);
}

export function useIsPageCapabilityMounted(): boolean {
  return usePageCapabilitiesStore(
    (state) =>
      state.dataTableMountCount > 0 ||
      state.bigCalendarMountCount > 0 ||
      state.teethDiagramMountCount > 0
  );
}
