import type { DataTableHook } from '@/hooks/common/data-table';

interface DataTableSearchProps<TData> {
  dataTable: DataTableHook<TData>;
  placeholder?: string;
  onSearchChange?: (value: string) => void;
}
