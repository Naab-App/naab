import type { Icon } from '@phosphor-icons/react';
import type {
  ColumnDef,
  PaginationState,
  RowSelectionState,
  SortingState,
  Table
} from '@tanstack/react-table';

export interface DataTableTab {
  label: string;
  value: string;
}

export interface DataTableTabsConfig<TData> {
  field: keyof TData;
  tabs: DataTableTab[];
  allLabel?: string;
}

export interface DataTableAction {
  label: string;
  onClick: () => void;
  icon?: Icon;
  disabled?: boolean;
  disabledReason?: string;
}

export interface DataTableBulkAction<TData> {
  label: string;
  onClick: (selectedRows: TData[]) => void;
  icon?: Icon;
  variant?: 'default' | 'destructive';
}

export interface DataTablePageProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  tabs?: DataTableTabsConfig<TData>;
  action?: DataTableAction;
  pageSize?: number;
  emptyMessage?: string;
  tabFilter?: string;
  onTabFilterChange?: (value: string) => void;
}

export interface DataTableState {
  sorting: SortingState;
  rowSelection: RowSelectionState;
  pagination: PaginationState;
  tabFilter: string;
}

export interface DataTableContextValue<TData> {
  table: Table<TData>;
  tabFilter: string;
  setTabFilter: (value: string) => void;
  totalRows: number;
}

export type { ColumnDef, Table };

