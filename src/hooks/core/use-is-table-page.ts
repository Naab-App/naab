import { useDataTablePageStore } from '@/stores/data-table-page';

export function useIsTablePage(): boolean {
  return useDataTablePageStore((state) => state.mountCount > 0);
}
