import type { ElementType, MouseEvent, PointerEvent, ReactNode } from 'react';
import type { FilterFieldDefinition } from '@/@types/common/advanced-filters';
import type {
  DataTableAction,
  DataTableRowActionsConfig,
  DataTableSelectionConfig,
  DataTableTabsConfig
} from '@/@types/common/data-table';
import type { PermissionRequirement } from '@/@types/common/permissions';
import type { Icon } from '@phosphor-icons/react';
import type { ColumnDef, SortingState } from '@tanstack/react-table';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import type { ServerPaginationConfig } from '@/hooks/common/data-table';
import type { ColumnSortMapping } from '@/hooks/common/sorting';

interface DataTablePageLabels {
  allTabLabel?: string;
  entriesKey?: string;
  entriesIcon?: Icon;
  documentsKey?: string;
  emptyTitle?: string;
  emptyDescription?: string;
  criteriaEmptyTitle?: string;
  criteriaEmptyDescription?: string;
  errorTitle?: string;
  errorDescription?: string;
  retryLabel?: string;
  emptyIcon?: ElementType;
  searchPlaceholder?: string;
}

export interface DataTablePageProps<
  TData,
  TValue,
  TTab extends string = string
> {
  tableId?: string;
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  isSourceEmpty?: boolean;
  isFetching?: boolean;
  isLoading?: boolean;
  isError?: boolean;
  error?: unknown;
  onRetry?: () => void;
  tabs?: DataTableTabsConfig<TData>;
  action?: DataTableAction;
  actionPermission?: PermissionRequirement;
  selection?: DataTableSelectionConfig<TData>;
  rowActions?: DataTableRowActionsConfig<TData>;
  pageSize?: number;
  labels?: DataTablePageLabels;
  onRowClick?: (row: TData) => void;
  isRowClickable?: (row: TData) => boolean;
  shouldIgnoreRowClick?: (
    row: TData,
    event: MouseEvent<HTMLTableRowElement> | PointerEvent<HTMLTableRowElement>
  ) => boolean;
  getRowClassName?: (row: TData) => string;
  isRowExpanded?: (row: TData) => boolean;
  canExpand?: (row: TData) => boolean;
  renderExpandedRow?: (row: TData, colSpan: number) => ReactNode;
  onRowHover?: (row: TData) => void;
  onVisibleRowsChange?: (rows: TData[]) => void;
  onSearchChange?: (value: string) => void;
  containerClassName?: string;
  /** Embedded in a parent scroll area (e.g. settings tabs) — avoids nested mobile scroll. */
  embedded?: boolean;
  tabFilter?: TTab;
  onTabFilterChange?: (value: TTab) => void;
  customFilterFn?: (item: TData, filterValue: string) => boolean;
  customFilter?: ReactNode;
  hideSearch?: boolean;
  searchFields?: (keyof TData)[];
  initialSorting?: SortingState;
  onSortingChange?: (sorting: SortingState) => void;
  serverPagination?: ServerPaginationConfig;
  columnSortMapping?: ColumnSortMapping;
  clientSortedColumnIds?: string[];
  manualTabFilter?: boolean;
  serverSideTabs?: boolean;
  serverSideSearch?: boolean;
  filterFields?: FilterFieldDefinition[];
  savedFiltersFeature?: string;
  advancedFilters?: AdvancedFiltersResultHook;
  minVisibleRows?: number;
  rowHeight?: number;
  highlightedRowId?: string;
  highlightedRowClassName?: string;
  instantHighlightedRowEntry?: boolean;
  getRowId?: (row: TData) => string;
  onHighlightHandled?: () => void;
  searchResetToken?: string;
}
