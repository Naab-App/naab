import type { MouseEvent, PointerEvent, RefObject } from 'react';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import type {
  DataTableCoreLabels,
  DataTableEmptyStateKind,
  HeaderRenderModel,
  RowRenderModel
} from '@/@types/common/components/data-table/data-table-core';
import type {
  ColumnAlign,
  ColumnSizingResult,
  ColumnSortValue,
  DataTableCoreLogicPropsHook,
  DataTableCoreLogicResult,
  SortState
} from '@/@types/common/components/data-table/data-table-core.logic';
import type { DataTableRowActionsConfig } from '@/@types/common/data-table';
import type { DragEndEvent } from '@dnd-kit/core';
import { MouseSensor, TouchSensor, useSensor, useSensors } from '@dnd-kit/core';
import type { Cell, Column, Header, Row } from '@tanstack/react-table';
import {
  resolveDataTableRowActions,
  shouldShowDataTableRowContextMenu
} from '@/components/common/data-table/data-table-row-actions-cell/data-table-row-action-utils';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import type { PermissionData } from '@/utils/core/permissions/permission-evaluator';

const ICON_ACTIONS_WIDTH = 70;
const ACTIONS_WIDTH = 140;
const DEFAULT_DATA_COLUMN_MIN_WIDTH = 120;
const ALIGN_CLASSES = { text: 'text-start', justify: 'justify-start' } as const;
const OPEN_ROW_MENU_POPUP_SELECTOR = '[data-slot="menu-popup"][data-open]';
const INTERACTIVE_SELECTOR =
  'button, a[href], input, select, textarea, [role="button"], [role="menuitem"]';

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
  if (isPositiveFiniteNumber(metaWidth)) return metaWidth;
  if (isPositiveFiniteNumber(sharedActionsWidth)) return sharedActionsWidth;
  return isIconActionsColumn(column) ? ICON_ACTIONS_WIDTH : ACTIONS_WIDTH;
}

function getExplicitColumnWidth<TData>(column: Column<TData, unknown>) {
  const size = column.columnDef.size;
  return isPositiveFiniteNumber(size) ? size : null;
}

function getDataColumnMinWidth<TData>(column: Column<TData, unknown>): number {
  const metaMinWidth = column.columnDef.meta?.minWidth;
  if (isPositiveFiniteNumber(metaMinWidth)) return metaMinWidth;
  const explicitWidth = getExplicitColumnWidth(column);
  return explicitWidth ?? DEFAULT_DATA_COLUMN_MIN_WIDTH;
}

function buildColumnSizing<TData>(
  columns: Column<TData, unknown>[],
  sharedActionsWidth?: number
): ColumnSizingResult {
  const widths: Record<string, string> = {};
  const minWidths: Record<string, string> = {};
  if (columns.length === 0) return { widths, minWidths };

  const actionColumns: Column<TData, unknown>[] = [];
  const explicitWidthColumns: Array<{
    column: Column<TData, unknown>;
    width: number;
  }> = [];
  const flexibleColumns: Column<TData, unknown>[] = [];
  let totalFixedWidth = 0;

  for (const column of columns) {
    if (isActionsColumn(column)) {
      actionColumns.push(column);
      continue;
    }
    const explicitWidth = getExplicitColumnWidth(column);
    if (explicitWidth !== null) {
      explicitWidthColumns.push({ column, width: explicitWidth });
    } else {
      flexibleColumns.push(column);
    }
  }

  for (const column of actionColumns) {
    const fixedWidth = getActionsColumnWidth(column, sharedActionsWidth);
    widths[column.id] = `${fixedWidth}px`;
    minWidths[column.id] = `${fixedWidth}px`;
    totalFixedWidth += fixedWidth;
  }

  for (const { column, width } of explicitWidthColumns) {
    widths[column.id] = `${width}px`;
    totalFixedWidth += width;
    minWidths[column.id] = `${getDataColumnMinWidth(column)}px`;
  }

  const flexibleWidth =
    flexibleColumns.length === 0
      ? undefined
      : totalFixedWidth > 0
        ? `calc((100% - ${totalFixedWidth}px) * ${(1 / flexibleColumns.length).toFixed(4)})`
        : `${(100 / flexibleColumns.length).toFixed(3)}%`;

  for (const column of flexibleColumns) {
    if (flexibleWidth) widths[column.id] = flexibleWidth;
    minWidths[column.id] = `${getDataColumnMinWidth(column)}px`;
  }

  return { widths, minWidths };
}

export function getColumnAlign(_meta?: unknown): ColumnAlign {
  return 'start';
}

export function getAlignClasses(_align: ColumnAlign) {
  return ALIGN_CLASSES;
}

function getColumnSort(
  canSort: boolean,
  sortState: SortState
): ColumnSortValue {
  if (!canSort) return undefined;
  if (sortState === false) return 'none';
  return sortState === 'asc' ? 'ascending' : 'descending';
}

function hasOpenRowActionsMenuPopup(): boolean {
  return (
    typeof document !== 'undefined' &&
    document.querySelector(OPEN_ROW_MENU_POPUP_SELECTOR) !== null
  );
}

function isInteractiveTarget(event: {
  target: EventTarget | null;
  currentTarget: HTMLTableRowElement;
}): boolean {
  const interactive = (event.target as HTMLElement).closest?.(
    INTERACTIVE_SELECTOR
  );
  return !!(interactive && event.currentTarget.contains(interactive));
}

export function resolveDataTableEmptyState(
  labels?: DataTableCoreLabels,
  options?: {
    isSourceEmpty?: boolean;
    emptyStateKind?: DataTableEmptyStateKind;
  }
) {
  const emptyStateKind =
    options?.emptyStateKind ??
    ((options?.isSourceEmpty ?? true) ? 'source-empty' : 'criteria-empty');

  let title: string | undefined;
  let description: string | undefined;
  let retryLabel: string | undefined;

  if (emptyStateKind === 'error') {
    title = labels?.errorTitle;
    description = labels?.errorDescription;
    retryLabel = labels?.retryLabel;
  } else if (emptyStateKind === 'source-empty') {
    title = labels?.emptyTitle;
    description = labels?.emptyDescription;
  } else {
    title = labels?.criteriaEmptyTitle ?? labels?.emptyTitle;
    description = labels?.criteriaEmptyDescription ?? labels?.emptyDescription;
  }

  if (emptyStateKind === 'error') {
    title ??= 'Data could not be loaded';
    description ??= 'Please try again in a moment.';
  } else if (emptyStateKind === 'source-empty') {
    title ??= 'No results found';
  } else {
    title ??= 'No matching results';
    description ??= "Your criteria doesn't match what's currently in here.";
  }

  return { title, description, retryLabel, icon: labels?.emptyIcon };
}

export function buildHeaderRenderModel<TData>(
  header: Header<TData, unknown>,
  options: {
    isDndEnabled: boolean;
    widths: Record<string, string>;
    minWidths: Record<string, string>;
    fallbackColumnWidth: string | undefined;
  }
): HeaderRenderModel<TData> {
  const isPlaceholder = header.isPlaceholder;
  const canSort = header.column.getCanSort();

  return {
    header,
    alignClasses: ALIGN_CLASSES,
    width: options.widths[header.column.id] ?? options.fallbackColumnWidth,
    minWidth: options.minWidths[header.column.id],
    canSort,
    canDrag:
      options.isDndEnabled &&
      header.column.id !== 'actions' &&
      !isPlaceholder,
    isPlaceholder,
    columnSort: getColumnSort(canSort, header.column.getIsSorted())
  };
}

export function buildRowRenderModel<TData>(
  row: Row<TData>,
  options: {
    rowActions?: DataTableRowActionsConfig<TData>;
    permissionData?: PermissionData | null;
    isPermissionsReady?: boolean;
    filterCells: (cells: Cell<TData, unknown>[]) => Cell<TData, unknown>[];
    onRowClick?: (row: TData) => void;
    isRowClickable?: (row: TData) => boolean;
    isRowExpanded?: (row: TData) => boolean;
    canExpand?: (row: TData) => boolean;
  }
): RowRenderModel<TData> {
  const original = row.original;
  const rowActionItems = resolveDataTableRowActions(
    original,
    options.rowActions,
    options.permissionData,
    options.isPermissionsReady
  );

  return {
    id: row.id,
    original,
    cells: options.filterCells(row.getVisibleCells()),
    rowActionItems,
    showContextMenu: shouldShowDataTableRowContextMenu(
      options.rowActions,
      rowActionItems
    ),
    isClickable:
      !!options.onRowClick && (options.isRowClickable?.(original) ?? true),
    isExpanded: options.isRowExpanded?.(original) ?? false,
    canExpand: options.canExpand?.(original) ?? true
  };
}

interface DataTableRowActivationOptions<TData> {
  suppressRowActivationAfterMenuDismissRef: RefObject<boolean>;
  shouldIgnoreRowClick?: (
    row: TData,
    event: MouseEvent<HTMLTableRowElement> | PointerEvent<HTMLTableRowElement>
  ) => boolean;
}

function isRowActivationBlocked<TData>(
  row: TData,
  event: MouseEvent<HTMLTableRowElement> | PointerEvent<HTMLTableRowElement>,
  options: DataTableRowActivationOptions<TData>
): boolean {
  return (
    options.suppressRowActivationAfterMenuDismissRef.current ||
    hasOpenRowActionsMenuPopup() ||
    isInteractiveTarget(event) ||
    (options.shouldIgnoreRowClick?.(row, event) ?? false)
  );
}

export function shouldActivateDataTableRow<TData>(
  rowModel: RowRenderModel<TData>,
  event: MouseEvent<HTMLTableRowElement> | PointerEvent<HTMLTableRowElement>,
  options: DataTableRowActivationOptions<TData>
): boolean {
  return (
    rowModel.isClickable &&
    event.button === 0 &&
    !isRowActivationBlocked(rowModel.original, event, options)
  );
}

export function shouldPrepareDataTableRowActivation<TData>(
  rowModel: RowRenderModel<TData>,
  event: PointerEvent<HTMLTableRowElement>,
  options: DataTableRowActivationOptions<TData>
): boolean {
  return !isRowActivationBlocked(rowModel.original, event, options);
}

export function shouldActivateDataTableRowFromKeyboard<TData>(
  rowModel: RowRenderModel<TData>,
  options: Pick<
    DataTableRowActivationOptions<TData>,
    'suppressRowActivationAfterMenuDismissRef'
  >
): boolean {
  return (
    rowModel.isClickable &&
    !options.suppressRowActivationAfterMenuDismissRef.current &&
    !hasOpenRowActionsMenuPopup()
  );
}

export function useDataTableRowMenuDismissSuppression() {
  const suppressRowActivationAfterMenuDismissRef = useRef(false);
  const suppressClearRafRef = useRef<number | null>(null);

  useEffect(() => {
    const scheduleClearSuppress = () => {
      if (suppressClearRafRef.current !== null) {
        cancelAnimationFrame(suppressClearRafRef.current);
      }
      suppressClearRafRef.current = requestAnimationFrame(() => {
        suppressClearRafRef.current = null;
        suppressRowActivationAfterMenuDismissRef.current = false;
      });
    };

    const armSuppress = (target: EventTarget | null) => {
      const popup = document.querySelector(OPEN_ROW_MENU_POPUP_SELECTOR);
      if (
        popup instanceof Element &&
        target instanceof Node &&
        !popup.contains(target)
      ) {
        suppressRowActivationAfterMenuDismissRef.current = true;
      }
    };

    const onPointerDownCapture = (event: Event) => {
      if (event instanceof PointerEvent && event.button === 0) {
        armSuppress(event.target);
      }
    };

    const onPointerEndCapture = (event: Event) => {
      if (
        event instanceof PointerEvent &&
        event.button === 0 &&
        suppressRowActivationAfterMenuDismissRef.current
      ) {
        scheduleClearSuppress();
      }
    };

    const onPointerCancelCapture = () => {
      if (suppressRowActivationAfterMenuDismissRef.current) {
        scheduleClearSuppress();
      }
    };

    const onTouchStartCapture = (event: Event) => {
      if (event instanceof TouchEvent) armSuppress(event.target);
    };

    const onTouchEndCapture = () => {
      if (suppressRowActivationAfterMenuDismissRef.current) {
        scheduleClearSuppress();
      }
    };

    const capture = true;
    window.addEventListener('pointerdown', onPointerDownCapture, capture);
    window.addEventListener('pointerup', onPointerEndCapture, capture);
    window.addEventListener('pointercancel', onPointerCancelCapture, capture);
    window.addEventListener('touchstart', onTouchStartCapture, {
      capture,
      passive: true
    });
    window.addEventListener('touchend', onTouchEndCapture, {
      capture,
      passive: true
    });

    return () => {
      window.removeEventListener('pointerdown', onPointerDownCapture, capture);
      window.removeEventListener('pointerup', onPointerEndCapture, capture);
      window.removeEventListener(
        'pointercancel',
        onPointerCancelCapture,
        capture
      );
      window.removeEventListener('touchstart', onTouchStartCapture, capture);
      window.removeEventListener('touchend', onTouchEndCapture, capture);
      if (suppressClearRafRef.current !== null) {
        cancelAnimationFrame(suppressClearRafRef.current);
        suppressClearRafRef.current = null;
      }
    };
  }, []);

  return suppressRowActivationAfterMenuDismissRef;
}

export function useDataTableCoreLogic<TData>(
  props: DataTableCoreLogicPropsHook<TData>
): DataTableCoreLogicResult<TData> {
  const { isMobile } = useBreakpoint();
  const { onColumnReorder, rowActions, table } = props;
  const isDndEnabled = !!onColumnReorder && !isMobile;

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 300, tolerance: 5 }
    })
  );

  const setDocumentCursor = useCallback((cursor: string) => {
    if (typeof document === 'undefined') return;
    document.body.style.cursor = cursor;
  }, []);

  const handleDragStart = useCallback(() => {
    setDocumentCursor('grabbing');
  }, [setDocumentCursor]);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      setDocumentCursor('');
      const { active, over } = event;
      if (!over || active.id === over.id) return;
      onColumnReorder?.(String(active.id), String(over.id));
    },
    [onColumnReorder, setDocumentCursor]
  );

  const handleDragCancel = useCallback(() => {
    setDocumentCursor('');
  }, [setDocumentCursor]);

  const renderedLeafColumns = table.getVisibleLeafColumns();
  const sortableColumnIds = useMemo(
    () =>
      renderedLeafColumns
        .filter((column) => column.id !== 'actions')
        .map((column) => column.id),
    [renderedLeafColumns]
  );
  const columnSizing = useMemo(
    () =>
      buildColumnSizing(renderedLeafColumns, rowActions?.actionsColumnWidth),
    [renderedLeafColumns, rowActions?.actionsColumnWidth]
  );

  return {
    isMobile,
    isDndEnabled,
    activeColumnId: null,
    sensors,
    handleDragStart,
    handleDragEnd,
    handleDragCancel,
    sortableColumnIds,
    renderedLeafColumns,
    filterHeaders: <TData,>(headers: Header<TData, unknown>[]) => headers,
    filterCells: <TData,>(cells: Cell<TData, unknown>[]) => cells,
    columnSizing,
    fallbackColumnWidth: undefined,
    visibleColumnsCount: renderedLeafColumns.length
  };
}
