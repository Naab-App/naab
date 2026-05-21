import type { ElementType, MouseEvent, PointerEvent, ReactNode } from 'react';
import type {
  DataTableRowActionsConfig,
  DataTableSelectionState,
  ResolvedDataTableRowAction
} from '@/@types/common/data-table';
import type { Cell, Header } from '@tanstack/react-table';
import type { getAlignClasses } from '@/components/common/data-table/data-table-core/data-table-core.logic';
import type { DataTableHook } from '@/hooks/common/data-table';

export interface DataTableCoreLabels {
  emptyTitle?: string;
  emptyDescription?: string;
  criteriaEmptyTitle?: string;
  criteriaEmptyDescription?: string;
  errorTitle?: string;
  errorDescription?: string;
  retryLabel?: string;
  emptyIcon?: ElementType;
}

export type DataTableEmptyStateKind =
  | 'source-empty'
  | 'criteria-empty'
  | 'error';

export interface DataTableCoreProps<TData> {
  dataTable: Pick<DataTableHook<TData>, 'table' | 'tableRenderState'>;
  containerClassName?: string;
  headerClassName?: string;
  headerRowClassName?: string;
  headerCellClassName?: string;
  labels?: DataTableCoreLabels;
  isSourceEmpty?: boolean;
  emptyStateKind?: DataTableEmptyStateKind;
  emptyTitle?: string;
  emptyDescription?: string;
  criteriaEmptyTitle?: string;
  criteriaEmptyDescription?: string;
  errorTitle?: string;
  errorDescription?: string;
  retryLabel?: string;
  emptyIcon?: ElementType;
  onRetry?: () => void;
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
  onColumnReorder?: (activeId: string, overId: string) => void;
  selection?: DataTableSelectionState<TData>;
  rowActions?: DataTableRowActionsConfig<TData>;
  hideEmptyState?: boolean;
  suppressRowInteractions?: boolean;
  highlightedRowId?: string;
  highlightedRowClassName?: string;
  suppressHighlightedRowTransition?: boolean;
  highlightVersion?: number;
  getRowId?: (row: TData) => string;
}

export interface HeaderRenderModel<TData> {
  header: Header<TData, unknown>;
  alignClasses: ReturnType<typeof getAlignClasses>;
  width: string | undefined;
  minWidth: string | undefined;
  canSort: boolean;
  canDrag: boolean;
  isPlaceholder: boolean;
  columnSort: 'ascending' | 'descending' | 'none' | undefined;
}

export interface RowRenderModel<TData> {
  id: string;
  original: TData;
  cells: Cell<TData, unknown>[];
  rowActionItems: ResolvedDataTableRowAction<TData>[];
  showContextMenu: boolean;
  isClickable: boolean;
  isExpanded: boolean;
  canExpand: boolean;
}
