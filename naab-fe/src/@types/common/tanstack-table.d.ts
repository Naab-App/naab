import type { RowData } from '@tanstack/react-table';
import type { FilterFieldOption, FilterFieldType } from './advanced-filters';

declare module '@tanstack/react-table' {
  interface ColumnMeta<TData extends RowData, TValue> {
    align?: 'start' | 'center' | 'end';
    actionsWidth?: number;
    minWidth?: number;
    columnSettingsDefaultVisible?: boolean;

    filterable?: boolean;
    filterType?: FilterFieldType;
    filterLabel?: string;
    filterOptions?: FilterFieldOption[];
    filterIcon?: React.ElementType;
  }
}
