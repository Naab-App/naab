import { useCallback, useMemo, useState } from 'react';
import type { DataTableRowActionsConfig } from '@/@types/common/data-table';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import type { Cell, Column, Header, Table } from '@tanstack/react-table';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';

type ColumnAlign = 'start' | 'center' | 'end';
type SortState = 'asc' | 'desc' | false;
type HeaderAriaSort = 'ascending' | 'descending' | 'none' | undefined;

interface ColumnSizingResult {
  widths: Record<string, string>;
  minWidths: Record<string, string>;
}

interface UseDataTableCoreLogicOptions<TData> {
  table: Table<TData>;
  rowActions?: DataTableRowActionsConfig<TData>;
  onColumnReorder?: (activeId: string, overId: string) => void;
}

interface DataTableCoreLogicResult<TData> {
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

const ICON_ACTIONS_WIDTH = 70;
const ACTIONS_WIDTH = 140;
const ALIGN_CLASSES = { text: 'text-start', justify: 'justify-start' } as const;

function isPositiveFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function isActionsColumn<TData>(column: Column<TData, unknown>) {
  return column.id === 'actions';
}

function isIconActionsColumn<TData>(column: Column<TData, unknown>): boolean {
  return (
    isActionsColumn(column) &&
    typeof column.columnDef.header === 'string' &&
    column.columnDef.header.trim() === ''
  );
}

function getActionsColumnWidth<TData>(
  column: Column<TData, unknown>,
  sharedActionsWidth?: number
): number {
  const metaWidth = column.columnDef.meta?.actionsWidth;
  if (isPositiveFiniteNumber(metaWidth)) {
    return metaWidth;
  }
  if (isPositiveFiniteNumber(sharedActionsWidth)) {
    return sharedActionsWidth;
  }

  return isIconActionsColumn(column) ? ICON_ACTIONS_WIDTH : ACTIONS_WIDTH;
}

function getDataColumnWeight<TData>(
  column: Column<TData, unknown>,
  indexInData: number,
  hasExplicitSizes: boolean
): number {
  const align = getColumnAlign(column.columnDef.meta);
  const explicitSize = (column.columnDef as { size?: number }).size;

  if (hasExplicitSizes) {
    if (isPositiveFiniteNumber(explicitSize)) {
      return explicitSize;
    }
    if (align === 'start') {
      return indexInData === 0 ? 220 : 180;
    }

    return 130;
  }

  const base = align === 'start' ? 2 : 1.25;

  return indexInData === 0 ? base + 0.5 : base;
}

function getDataColumnMinWidth<TData>(column: Column<TData, unknown>): number {
  const metaMinWidth = column.columnDef.meta?.minWidth;
  if (isPositiveFiniteNumber(metaMinWidth)) {
    return metaMinWidth;
  }

  const explicitSize = (column.columnDef as { size?: number }).size;
  if (isPositiveFiniteNumber(explicitSize)) {
    return explicitSize;
  }

  const align = getColumnAlign(column.columnDef.meta);

  return align === 'start' ? 120 : 100;
}

function buildColumnSizing<TData>(
  columns: Column<TData, unknown>[],
  sharedActionsWidth?: number
): ColumnSizingResult {
  if (columns.length === 0) {
    return { widths: {}, minWidths: {} };
  }

  const actionColumns = columns.filter((column) => isActionsColumn(column));
  const totalFixedWidth = actionColumns.reduce(
    (sum, column) => sum + getActionsColumnWidth(column, sharedActionsWidth),
    0
  );
  const dataColumns = columns.filter((column) => !isActionsColumn(column));
  const hasExplicitSizes = dataColumns.some((column) =>
    isPositiveFiniteNumber((column.columnDef as { size?: number }).size)
  );

  const dataWeights = dataColumns.map((column, index) =>
    getDataColumnWeight(column, index, hasExplicitSizes)
  );
  const totalWeight = dataWeights.reduce((sum, weight) => sum + weight, 0) || 1;
  const dataPercents = dataWeights.map(
    (weight) => (weight / totalWeight) * 100
  );

  const widths: Record<string, string> = {};
  const minWidths: Record<string, string> = {};

  for (const column of actionColumns) {
    const fixedWidth = getActionsColumnWidth(column, sharedActionsWidth);
    widths[column.id] = `${fixedWidth}px`;
    minWidths[column.id] = `${fixedWidth}px`;
  }

  for (let index = 0; index < dataColumns.length; index += 1) {
    const column = dataColumns[index];
    const percent = dataPercents[index] ?? 0;

    widths[column.id] =
      totalFixedWidth > 0
        ? `calc((100% - ${totalFixedWidth}px) * ${(percent / 100).toFixed(4)})`
        : `${percent.toFixed(3)}%`;
    minWidths[column.id] = `${getDataColumnMinWidth(column)}px`;
  }

  return { widths, minWidths };
}

export function getDataTableColumnSizing<TData>(
  columns: Column<TData, unknown>[],
  sharedActionsWidth?: number
): ColumnSizingResult {
  return buildColumnSizing(columns, sharedActionsWidth);
}

export function getColumnAlign(_meta?: unknown): ColumnAlign {
  if (
    _meta &&
    typeof _meta === 'object' &&
    'align' in _meta &&
    (_meta.align === 'center' || _meta.align === 'end')
  ) {
    return _meta.align;
  }

  return 'start';
}

export function getAlignClasses(_align: ColumnAlign) {
  if (_align === 'center') {
    return {
      text: 'text-center',
      justify: 'justify-center'
    } as const;
  }

  if (_align === 'end') {
    return {
      text: 'text-end',
      justify: 'justify-end'
    } as const;
  }

  return ALIGN_CLASSES;
}

export function getAriaSort(
  canSort: boolean,
  sortState: SortState
): HeaderAriaSort {
  if (!canSort) {
    return undefined;
  }
  if (sortState === 'asc') {
    return 'ascending';
  }
  if (sortState === 'desc') {
    return 'descending';
  }

  return 'none';
}

export function useDataTableCoreLogic<TData>(
  options: UseDataTableCoreLogicOptions<TData>
): DataTableCoreLogicResult<TData> {
  const { isMobile } = useBreakpoint();
  const { onColumnReorder, rowActions, table } = options;
  const isDndEnabled = Boolean(onColumnReorder);

  const [activeColumnId, setActiveColumnId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(MouseSensor, {
      activationConstraint: { distance: 8 }
    }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 300, tolerance: 5 }
    })
  );

  const setDocumentCursor = useCallback((cursor: string) => {
    if (typeof document === 'undefined') {
      return;
    }
    document.body.style.cursor = cursor;
  }, []);

  const handleDragStart = useCallback(
    (event: DragStartEvent) => {
      setDocumentCursor('grabbing');
      setActiveColumnId(String(event.active.id));
    },
    [setDocumentCursor]
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setDocumentCursor('');
      setActiveColumnId(null);
      const { active, over } = event;
      if (!over || active.id === over.id) {
        return;
      }
      onColumnReorder?.(String(active.id), String(over.id));
    },
    [onColumnReorder, setDocumentCursor]
  );

  const handleDragCancel = useCallback(() => {
    setDocumentCursor('');
    setActiveColumnId(null);
  }, [setDocumentCursor]);

  const renderedLeafColumns = table.getAllLeafColumns();

  const sortableColumnIds = useMemo(
    () =>
      renderedLeafColumns
        .filter((column) => column.id !== 'actions')
        .map((column) => column.id),
    [renderedLeafColumns]
  );

  const filterHeaders = useCallback(
    (headers: Header<TData, unknown>[]) => headers,
    []
  );

  const filterCells = useCallback((cells: Cell<TData, unknown>[]) => cells, []);

  const columnSizing = useMemo(() => {
    return getDataTableColumnSizing(
      renderedLeafColumns,
      rowActions?.actionsColumnWidth
    );
  }, [renderedLeafColumns, rowActions?.actionsColumnWidth]);

  const visibleColumnsCount = renderedLeafColumns.length;
  const fallbackColumnWidth =
    visibleColumnsCount > 0
      ? `${(100 / visibleColumnsCount).toFixed(3)}%`
      : undefined;

  return {
    isMobile,
    isDndEnabled,
    activeColumnId,
    sensors,
    handleDragStart,
    handleDragEnd,
    handleDragCancel,
    sortableColumnIds,
    renderedLeafColumns,
    filterHeaders,
    filterCells,
    columnSizing,
    fallbackColumnWidth,
    visibleColumnsCount
  };
}
