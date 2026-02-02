import type { Icon } from '@phosphor-icons/react';
import type {
  ColumnDef,
  PaginationState,
  SortingState,
  Table
} from '@tanstack/react-table';

import type { Permission } from '@/constants/core/permissions';

export interface DataTableTab {
  label: string;
  value: string;
}

export interface DataTableTabsConfig<TData> {
  field: keyof TData;
  tabs: DataTableTab[];
  allLabel?: string;
  tabMinWidth?: number;
  tabMaxWidth?: number;
}

export interface DataTableAction {
  label: string;
  onClick: () => void;
  icon?: Icon;
  loading?: boolean;
  disabled?: boolean;
  disabledReason?: string;
  permission?: Permission;
}

export interface DataTablePageProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  isFetching?: boolean;
  isLoading?: boolean;
  tabs?: DataTableTabsConfig<TData>;
  action?: DataTableAction;
  pageSize?: number;
  emptyMessage?: string;
  tabFilter?: string;
  onTabFilterChange?: (value: string) => void;
}

export interface DataTableState {
  sorting: SortingState;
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
