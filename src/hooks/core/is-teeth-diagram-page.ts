import { useTeethDiagramPageStore } from '@/stores/teeth-diagram-page';

export function useIsTeethDiagramPage(): boolean {
  return useTeethDiagramPageStore((state) => state.mountCount > 0);
}
