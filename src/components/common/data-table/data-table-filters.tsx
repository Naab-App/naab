import type {
  ActiveFilters,
  DataTableFiltersConfig
} from '@/@types/common/data-table-filters';

import type { DataTableHook } from '@/hooks/common/data-table';

interface DataTableFiltersProps<TData> {
  dataTable: DataTableHook<TData>;
  config: DataTableFiltersConfig;
  onFiltersChange?: (filters: ActiveFilters) => void;
}
