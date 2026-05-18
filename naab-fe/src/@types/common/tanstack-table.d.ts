import type { RowData } from '@tanstack/react-table';
import type { FilterFieldOption, FilterFieldType } from './advanced-filters';
import type { DataTableSortType } from '@/hooks/common/sorting';

declare module '@tanstack/react-table' {
  interface ColumnMeta<TData extends RowData, TValue> {
    align?: 'start' | 'center' | 'end';
    actionsWidth?: number;
    minWidth?: number;

    filterable?: boolean;
    filterType?: FilterFieldType;
    filterLabel?: string;
    filterOptions?: FilterFieldOption[];
    filterIcon?: React.ElementType;
    sortType?: DataTableSortType;
  }
}
