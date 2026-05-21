import type { RowData } from '@tanstack/react-table';
import type { FilterFieldOption, FilterFieldType } from './advanced-filters';
import type { DataTableSortType } from '@/hooks/common/sorting';

declare module '@tanstack/react-table' {
  interface ColumnMeta<TData extends RowData, TValue> {
    align?: 'start' | 'center' | 'end';
    actionsWidth?: number;
    minWidth?: number;

    filterable?: boolean;
    /** Backend / filter rule field id when it differs from accessorKey or column id */
    filterFieldId?: string;
    filterType?: FilterFieldType;
    filterLabel?: string;
    filterOptions?: FilterFieldOption[];
    filterIcon?: React.ElementType;
    sortType?: DataTableSortType;
  }
}
