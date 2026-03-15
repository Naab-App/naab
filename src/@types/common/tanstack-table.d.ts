import type { RowData } from '@tanstack/react-table';
import type { FilterFieldOption, FilterFieldType } from './advanced-filters';

export type TableSkeletonVariant =
  | 'text'
  | 'stacked'
  | 'avatar-text'
  | 'badge'
  | 'number'
  | 'currency'
  | 'swatch'
  | 'icon-actions';

export interface TableSkeletonConfig {
  variant: TableSkeletonVariant;
  widths?: string[];
}

declare module '@tanstack/react-table' {
  interface ColumnMeta<TData extends RowData, TValue> {
    align?: 'start' | 'center' | 'end';
    actionsWidth?: number;
    minWidth?: number;
    columnSettingsDefaultVisible?: boolean;
    skeleton?: TableSkeletonConfig;

    filterable?: boolean;
    filterType?: FilterFieldType;
    filterLabel?: string;
    filterOptions?: FilterFieldOption[];
    filterIcon?: React.ElementType;
  }
}
