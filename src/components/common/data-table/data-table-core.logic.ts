import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { DataTableRowActionsConfig } from '@/@types/common/data-table';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import {
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import type { Cell, Column, Header, Table } from '@tanstack/react-table';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';

type ColumnAlign = 'start';
type SortState = 'asc' | 'desc' | false;
type HeaderAriaSort = 'ascending' | 'descending' | 'none' | undefined;

interface ColumnMeta {
  hideOnMobile?: boolean;
  actionsWidth?: number;
  minWidth?: number;
}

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
  startSortTransitionLock: (columnId: string) => void;
  clearSortTransitionLock: (columnId: string) => void;
  isSortTransitionLocked: (columnId: string) => boolean;
}

const SORT_TRANSITION_LOCK_FALLBACK_MS = 420;
const ICON_ACTIONS_WIDTH = 100;
const ACTIONS_WIDTH = 140;
const ALIGN_CLASSES = { text: 'text-start', justify: 'justify-start' } as const;

function isPositiveFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function getColumnMeta(meta?: unknown): ColumnMeta {
  return (meta as ColumnMeta) ?? {};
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
  const metaWidth = getColumnMeta(column.columnDef.meta).actionsWidth;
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
  const metaMinWidth = getColumnMeta(column.columnDef.meta).minWidth;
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

export function isHiddenOnMobile(meta?: unknown): boolean {
  return Boolean(getColumnMeta(meta).hideOnMobile);
}

function filterMobileHiddenColumns<TItem>(
  items: TItem[],
  isMobile: boolean,
  getMeta: (item: TItem) => unknown
): TItem[] {
  if (!isMobile) {
    return items;
  }

  return items.filter((item) => !isHiddenOnMobile(getMeta(item)));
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

function useSortTransitionLock() {
  const sortLockTimeoutRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map()
  );
  const sortLockedColumnsRef = useRef<Set<string>>(new Set());
  const [, setSortLockVersion] = useState(0);

  const refreshSortLockState = useCallback(() => {
    setSortLockVersion((value) => value + 1);
  }, []);

  const clearSortTransitionLock = useCallback(
    (columnId: string) => {
      const timeoutId = sortLockTimeoutRef.current.get(columnId);
      if (timeoutId) {
        clearTimeout(timeoutId);
        sortLockTimeoutRef.current.delete(columnId);
      }

      if (sortLockedColumnsRef.current.delete(columnId)) {
        refreshSortLockState();
      }
    },
    [refreshSortLockState]
  );

  const startSortTransitionLock = useCallback(
    (columnId: string) => {
      const existingTimeout = sortLockTimeoutRef.current.get(columnId);
      if (existingTimeout) {
        clearTimeout(existingTimeout);
      }

      const wasLocked = sortLockedColumnsRef.current.has(columnId);
      sortLockedColumnsRef.current.add(columnId);
      if (!wasLocked) {
        refreshSortLockState();
      }

      const timeoutId = setTimeout(() => {
        clearSortTransitionLock(columnId);
      }, SORT_TRANSITION_LOCK_FALLBACK_MS);
      sortLockTimeoutRef.current.set(columnId, timeoutId);
    },
    [clearSortTransitionLock, refreshSortLockState]
  );

  const isSortTransitionLocked = useCallback((columnId: string) => {
    return sortLockedColumnsRef.current.has(columnId);
  }, []);

  useEffect(() => {
    const timeoutRef = sortLockTimeoutRef.current;
    const lockedRef = sortLockedColumnsRef.current;

    return () => {
      for (const timeoutId of timeoutRef.values()) {
        clearTimeout(timeoutId);
      }
      timeoutRef.clear();
      lockedRef.clear();
    };
  }, []);

  return {
    startSortTransitionLock,
    clearSortTransitionLock,
    isSortTransitionLocked
  };
}

export function getColumnAlign(_meta?: unknown): ColumnAlign {
  return 'start';
}

export function getAlignClasses(_align: ColumnAlign) {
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
  const isDndEnabled = Boolean(onColumnReorder) && !isMobile;
  const {
    startSortTransitionLock,
    clearSortTransitionLock,
    isSortTransitionLocked
  } = useSortTransitionLock();

  const sensors = useSensors(
    useSensor(PointerSensor, {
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
    (_event: DragStartEvent) => {
      setDocumentCursor('grabbing');
    },
    [setDocumentCursor]
  );

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setDocumentCursor('');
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
  }, [setDocumentCursor]);

  const allLeafColumns = table.getAllLeafColumns();
  const renderedLeafColumns = useMemo(
    () =>
      filterMobileHiddenColumns(
        allLeafColumns,
        isMobile,
        (column) => column.columnDef.meta
      ),
    [allLeafColumns, isMobile]
  );

  const sortableColumnIds = useMemo(
    () =>
      renderedLeafColumns
        .filter((column) => column.id !== 'actions')
        .map((column) => column.id),
    [renderedLeafColumns]
  );

  const filterHeaders = useCallback(
    (headers: Header<TData, unknown>[]) => {
      return filterMobileHiddenColumns(
        headers,
        isMobile,
        (header) => header.column.columnDef.meta
      );
    },
    [isMobile]
  );

  const filterCells = useCallback(
    (cells: Cell<TData, unknown>[]) => {
      return filterMobileHiddenColumns(
        cells,
        isMobile,
        (cell) => cell.column.columnDef.meta
      );
    },
    [isMobile]
  );

  const columnSizing = useMemo(() => {
    return buildColumnSizing(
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
    visibleColumnsCount,
    startSortTransitionLock,
    clearSortTransitionLock,
    isSortTransitionLocked
  };
}
