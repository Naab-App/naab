import { usePageCapabilitiesStore } from '@/stores/page-capabilities';

export function useIsTeethDiagramPage(): boolean {
  return usePageCapabilitiesStore((state) => state.teethDiagramMountCount > 0);
}
