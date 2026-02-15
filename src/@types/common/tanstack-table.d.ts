import type { RowData } from '@tanstack/react-table';
import type {
  FilterFieldOption,
  FilterFieldType
} from './advanced-filters';

declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    align?: 'start' | 'center' | 'end';
    hideOnMobile?: boolean;
    actionsWidth?: number;
    minWidth?: number;

    filterable?: boolean;
    filterType?: FilterFieldType;
    filterLabel?: string;
    filterOptions?: FilterFieldOption[];
    filterIcon?: React.ElementType;
  }
}
