import type { DataTableRowActionsConfig } from '@/@types/common/data-table';
import type { DragEndEvent, DragStartEvent, useSensors } from '@dnd-kit/core';
import type { Cell, Column, Header, Table } from '@tanstack/react-table';

export type ColumnAlign = 'start';

export type SortState = 'asc' | 'desc' | false;

export type HeaderAriaSort = 'ascending' | 'descending' | 'none' | undefined;

export interface ColumnSizingResult {
  widths: Record<string, string>;
  minWidths: Record<string, string>;
}

export interface UseDataTableCoreLogicOptions<TData> {
  table: Table<TData>;
  rowActions?: DataTableRowActionsConfig<TData>;
  onColumnReorder?: (activeId: string, overId: string) => void;
}

export interface DataTableCoreLogicResult<TData> {
  isMobile: boolean;
  isDndEnabled: boolean;
  activeColumnId: string | null;
  sensors: ReturnType<typeof useSensors>;
  handleDragStart: (_event: DragStartEvent) => void;
  handleDragEnd: (event: DragEndEvent) => void;
  handleDragCancel: () => void;
  sortableColumnIds: string[];
  renderedLeafColumns: Column<TData, unknown>[];
  filterHeaders: (
    headers: Header<TData, unknown>[]
  ) => Header<TData, unknown>[];
  filterCells: (cells: Cell<TData, unknown>[]) => Cell<TData, unknown>[];
  columnSizing: ColumnSizingResult;
  fallbackColumnWidth: string | undefined;
  visibleColumnsCount: number;
}
