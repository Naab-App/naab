import type { MouseEvent, PointerEvent, RefObject } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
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
  if (isPositiveFiniteNumber(metaWidth)) {
    return metaWidth;
  }
  if (isPositiveFiniteNumber(sharedActionsWidth)) {
    return sharedActionsWidth;
  }

  return isIconActionsColumn(column) ? ICON_ACTIONS_WIDTH : ACTIONS_WIDTH;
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

function getExplicitDataColumnWidth<TData>(column: Column<TData, unknown>) {
  const explicitSize = (column.columnDef as { size?: number }).size;
  if (isPositiveFiniteNumber(explicitSize)) {
    return explicitSize;
  }

  return null;
}

function buildColumnSizing<TData>(
  columns: Column<TData, unknown>[],
  sharedActionsWidth?: number
): ColumnSizingResult {
  if (columns.length === 0) {
    return { widths: {}, minWidths: {} };
  }

  const actionColumns = columns.filter((column) => isActionsColumn(column));
  const dataColumns = columns.filter((column) => !isActionsColumn(column));
  const explicitWidthColumns = dataColumns.filter(
    (column) => getExplicitDataColumnWidth(column) !== null
  );
  const flexibleColumns = dataColumns.filter(
    (column) => getExplicitDataColumnWidth(column) === null
  );

  const widths: Record<string, string> = {};
  const minWidths: Record<string, string> = {};
  let totalFixedWidth = 0;

  for (const column of actionColumns) {
    const fixedWidth = getActionsColumnWidth(column, sharedActionsWidth);
    widths[column.id] = `${fixedWidth}px`;
    minWidths[column.id] = `${fixedWidth}px`;
    totalFixedWidth += fixedWidth;
  }

  for (const column of explicitWidthColumns) {
    const explicitWidth = getExplicitDataColumnWidth(column);
    if (explicitWidth === null) {
      continue;
    }

    widths[column.id] = `${explicitWidth}px`;
    totalFixedWidth += explicitWidth;
    minWidths[column.id] = `${getDataColumnMinWidth(column)}px`;
  }

  const flexibleWidth =
    flexibleColumns.length === 0
      ? undefined
      : totalFixedWidth > 0
        ? `calc((100% - ${totalFixedWidth}px) * ${(1 / flexibleColumns.length).toFixed(4)})`
        : `${(100 / flexibleColumns.length).toFixed(3)}%`;

  for (const column of flexibleColumns) {
    if (flexibleWidth) {
      widths[column.id] = flexibleWidth;
    }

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

function hasOpenRowActionsMenuPopup(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }

  return document.querySelector(OPEN_ROW_MENU_POPUP_SELECTOR) !== null;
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
  const title =
    emptyStateKind === 'error'
      ? labels?.errorTitle
      : emptyStateKind === 'source-empty'
        ? labels?.emptyTitle
        : (labels?.criteriaEmptyTitle ?? labels?.emptyTitle);
  const description =
    emptyStateKind === 'error'
      ? labels?.errorDescription
      : emptyStateKind === 'source-empty'
        ? labels?.emptyDescription
        : (labels?.criteriaEmptyDescription ?? labels?.emptyDescription);

  return {
    title:
      title ??
      (emptyStateKind === 'error'
        ? 'Data could not be loaded'
        : emptyStateKind === 'source-empty'
          ? 'No results found'
          : 'No matching results'),
    description:
      description ??
      (emptyStateKind === 'error'
        ? 'Please try again in a moment.'
        : emptyStateKind === 'source-empty'
          ? undefined
          : "Your criteria doesn't match what's currently in here."),
    retryLabel: emptyStateKind === 'error' ? labels?.retryLabel : undefined,
    icon: labels?.emptyIcon
  };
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
  const align = getColumnAlign(header.column.columnDef.meta);
  const isPlaceholder = header.isPlaceholder;
  const isActionsColumn = header.column.id === 'actions';
  const canSort = header.column.getCanSort();
  const sortState = header.column.getIsSorted();

  return {
    header,
    alignClasses: getAlignClasses(align),
    width: options.widths[header.column.id] ?? options.fallbackColumnWidth,
    minWidth: options.minWidths[header.column.id],
    canSort,
    canDrag: options.isDndEnabled && !isActionsColumn && !isPlaceholder,
    isPlaceholder,
    columnSort: getColumnSort(canSort, sortState)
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

export function shouldActivateDataTableRow<TData>(
  rowModel: RowRenderModel<TData>,
  event: MouseEvent<HTMLTableRowElement> | PointerEvent<HTMLTableRowElement>,
  options: DataTableRowActivationOptions<TData>
): boolean {
  if (!rowModel.isClickable) {
    return false;
  }
  if (event.button !== 0) {
    return false;
  }
  if (options.suppressRowActivationAfterMenuDismissRef.current) {
    return false;
  }
  if (hasOpenRowActionsMenuPopup()) {
    return false;
  }
  if (isInteractiveTarget(event)) {
    return false;
  }
  if (options.shouldIgnoreRowClick?.(rowModel.original, event)) {
    return false;
  }

  return true;
}

export function shouldPrepareDataTableRowActivation<TData>(
  rowModel: RowRenderModel<TData>,
  event: PointerEvent<HTMLTableRowElement>,
  options: DataTableRowActivationOptions<TData>
): boolean {
  return (
    !options.suppressRowActivationAfterMenuDismissRef.current &&
    !hasOpenRowActionsMenuPopup() &&
    !isInteractiveTarget(event) &&
    !(options.shouldIgnoreRowClick?.(rowModel.original, event) ?? false)
  );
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

    const shouldSuppressForOpenMenuOutsideTarget = (
      target: EventTarget | null
    ) => {
      const popup = document.querySelector(OPEN_ROW_MENU_POPUP_SELECTOR);
      if (!popup || !(popup instanceof Element)) {
        return false;
      }
      if (!(target instanceof Node)) {
        return false;
      }

      return !popup.contains(target);
    };

    const onPointerDownCapture = (event: Event) => {
      if (!(event instanceof globalThis.PointerEvent)) {
        return;
      }
      if (event.button !== 0) {
        return;
      }
      if (!shouldSuppressForOpenMenuOutsideTarget(event.target)) {
        return;
      }
      suppressRowActivationAfterMenuDismissRef.current = true;
    };

    const onPointerEndCapture = (event: Event) => {
      if (!(event instanceof globalThis.PointerEvent)) {
        return;
      }
      if (!suppressRowActivationAfterMenuDismissRef.current) {
        return;
      }
      if (event.button !== 0) {
        return;
      }
      scheduleClearSuppress();
    };

    const onPointerCancelCapture = () => {
      if (!suppressRowActivationAfterMenuDismissRef.current) {
        return;
      }
      scheduleClearSuppress();
    };

    const onTouchStartCapture = (event: Event) => {
      if (!(event instanceof TouchEvent)) {
        return;
      }
      if (!shouldSuppressForOpenMenuOutsideTarget(event.target)) {
        return;
      }
      suppressRowActivationAfterMenuDismissRef.current = true;
    };

    const onTouchEndCapture = () => {
      if (!suppressRowActivationAfterMenuDismissRef.current) {
        return;
      }
      scheduleClearSuppress();
    };

    window.addEventListener('pointerdown', onPointerDownCapture, true);
    window.addEventListener('pointerup', onPointerEndCapture, true);
    window.addEventListener('pointercancel', onPointerCancelCapture, true);
    window.addEventListener('touchstart', onTouchStartCapture, {
      capture: true,
      passive: true
    });
    window.addEventListener('touchend', onTouchEndCapture, {
      capture: true,
      passive: true
    });

    return () => {
      window.removeEventListener('pointerdown', onPointerDownCapture, true);
      window.removeEventListener('pointerup', onPointerEndCapture, true);
      window.removeEventListener('pointercancel', onPointerCancelCapture, true);
      window.removeEventListener('touchstart', onTouchStartCapture, true);
      window.removeEventListener('touchend', onTouchEndCapture, true);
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

  const renderedLeafColumns = table.getVisibleLeafColumns();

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
    return buildColumnSizing(
      renderedLeafColumns,
      rowActions?.actionsColumnWidth
    );
  }, [renderedLeafColumns, rowActions?.actionsColumnWidth]);

  const visibleColumnsCount = renderedLeafColumns.length;
  const fallbackColumnWidth = undefined;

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
