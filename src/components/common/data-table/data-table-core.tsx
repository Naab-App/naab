import type { KeyboardEvent, MouseEvent, PointerEvent, ReactNode } from 'react';
import { Fragment, useEffect, useMemo, useRef } from 'react';
import type {
  DataTableRowActionsConfig,
  ResolvedDataTableRowAction
} from '@/@types/common/data-table';
import { DndContext, closestCenter } from '@dnd-kit/core';
import {
  restrictToHorizontalAxis,
  restrictToParentElement
} from '@dnd-kit/modifiers';
import {
  SortableContext,
  horizontalListSortingStrategy
} from '@dnd-kit/sortable';
import { flexRender } from '@tanstack/react-table';
import type { Cell, Header, Row } from '@tanstack/react-table';
import { useTranslation } from 'react-i18next';
import {
  getAlignClasses,
  getAriaSort,
  getColumnAlign,
  useDataTableCoreLogic
} from '@/components/common/data-table/data-table-core.logic';
import { DataTableHeaderContent } from '@/components/common/data-table/data-table-header-content';
import {
  resolveDataTableRowActions,
  shouldShowDataTableRowContextMenu
} from '@/components/common/data-table/data-table-row-action-utils';
import { DataTableRowActionsCell } from '@/components/common/data-table/data-table-row-actions-cell';
import { DataTableRowContextMenuItems } from '@/components/common/data-table/data-table-row-context-menu-items';
import { DraggableTableHeader } from '@/components/common/data-table/draggable-table-header';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuTrigger
} from '@/components/ui/context-menu';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import type { DataTableHook } from '@/hooks/common/data-table';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
import { cn } from '@/utils/common/cn';

interface DataTableCoreLabels {
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: React.ElementType;
}

interface DataTableCoreProps<TData> {
  dataTable: DataTableHook<TData>;
  containerClassName?: string;
  headerClassName?: string;
  headerRowClassName?: string;
  headerCellClassName?: string;
  labels?: DataTableCoreLabels;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: React.ElementType;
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
  rowActions?: DataTableRowActionsConfig<TData>;
  hideEmptyState?: boolean;
  suppressRowInteractions?: boolean;
  highlightedRowId?: string;
  highlightVersion?: number;
  getRowId?: (row: TData) => string;
}

interface HeaderRenderModel<TData> {
  header: Header<TData, unknown>;
  alignClasses: ReturnType<typeof getAlignClasses>;
  width: string | undefined;
  minWidth: string | undefined;
  canSort: boolean;
  canDrag: boolean;
  isPlaceholder: boolean;
  ariaSort: 'ascending' | 'descending' | 'none' | undefined;
}

interface RowRenderModel<TData> {
  id: string;
  original: TData;
  cells: Cell<TData, unknown>[];
  rowActionItems: ResolvedDataTableRowAction<TData>[];
  showContextMenu: boolean;
  isClickable: boolean;
  isExpanded: boolean;
  canExpand: boolean;
}

const HEADER_BASE_CLASSES =
  'font-medium text-text-table-header uppercase tracking-wider py-3 h-12.5 max-w-none min-w-0 overflow-hidden text-ellipsis';
const CELL_BASE_CLASSES =
  'text-[15px] py-3 max-w-none min-w-0 overflow-hidden text-ellipsis *:min-w-0 *:max-w-full **:min-w-0 **:max-w-full [&_span]:truncate [&_p]:truncate [&_a]:truncate [&_button]:truncate';

const OPEN_ROW_MENU_POPUP_SELECTOR = '[data-slot="menu-popup"][data-open]';

function hasOpenRowActionsMenuPopup(): boolean {
  if (typeof document === 'undefined') {
    return false;
  }

  return document.querySelector(OPEN_ROW_MENU_POPUP_SELECTOR) !== null;
}

const INTERACTIVE_SELECTOR =
  'button, a[href], input, select, textarea, [role="button"], [role="menuitem"]';

function isInteractiveTarget(event: {
  target: EventTarget | null;
  currentTarget: HTMLTableRowElement;
}): boolean {
  const interactive = (event.target as HTMLElement).closest?.(
    INTERACTIVE_SELECTOR
  );

  return Boolean(interactive && event.currentTarget.contains(interactive));
}

function resolveEmptyState(labels?: DataTableCoreLabels) {
  return {
    title: labels?.emptyTitle ?? 'No results found',
    description: labels?.emptyDescription,
    icon: labels?.emptyIcon
  };
}

function buildHeaderRenderModel<TData>(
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
    ariaSort: getAriaSort(canSort, sortState)
  };
}

function buildRowRenderModel<TData>(
  row: Row<TData>,
  options: {
    rowActions?: DataTableRowActionsConfig<TData>;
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
    options.rowActions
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
      Boolean(options.onRowClick) &&
      (options.isRowClickable?.(original) ?? true),
    isExpanded: options.isRowExpanded?.(original) ?? false,
    canExpand: options.canExpand?.(original) ?? true
  };
}

export function DataTableCore<TData>(props: DataTableCoreProps<TData>) {
  const { t } = useTranslation();
  const mouseImmediatePress = useMouseImmediatePress();
  const table = props.dataTable.table;
  const tableContainerRef = useRef<HTMLDivElement | null>(null);
  const suppressRowActivationAfterMenuDismissRef = useRef(false);
  const suppressClearRafRef = useRef<number | null>(null);
  const labels = useMemo(
    () =>
      resolveEmptyState({
        emptyTitle: props.labels?.emptyTitle ?? props.emptyTitle,
        emptyDescription:
          props.labels?.emptyDescription ?? props.emptyDescription,
        emptyIcon: props.labels?.emptyIcon ?? props.emptyIcon
      }),
    [
      props.emptyDescription,
      props.emptyIcon,
      props.emptyTitle,
      props.labels?.emptyDescription,
      props.labels?.emptyIcon,
      props.labels?.emptyTitle
    ]
  );

  const {
    columnSizing,
    fallbackColumnWidth,
    filterCells,
    filterHeaders,
    handleDragCancel,
    handleDragEnd,
    handleDragStart,
    isDndEnabled,
    renderedLeafColumns,
    sensors,
    sortableColumnIds,
    visibleColumnsCount
  } = useDataTableCoreLogic({
    table,
    rowActions: props.rowActions,
    onColumnReorder: props.onColumnReorder
  });

  const headerRows = table.getHeaderGroups().map((headerGroup) => ({
    id: headerGroup.id,
    headers: filterHeaders(headerGroup.headers).map((header) =>
      buildHeaderRenderModel(header, {
        isDndEnabled,
        widths: columnSizing.widths,
        minWidths: columnSizing.minWidths,
        fallbackColumnWidth
      })
    )
  }));

  const rowModels = table.getRowModel().rows.map((row) =>
    buildRowRenderModel(row, {
      rowActions: props.rowActions,
      filterCells,
      onRowClick: props.onRowClick,
      isRowClickable: props.isRowClickable,
      isRowExpanded: props.isRowExpanded,
      canExpand: props.canExpand
    })
  );

  const tryRowActivation = (
    rowModel: RowRenderModel<TData>,
    event: MouseEvent<HTMLTableRowElement> | PointerEvent<HTMLTableRowElement>
  ) => {
    if (!rowModel.isClickable) {
      return;
    }
    if (event.button !== 0) {
      return;
    }
    if (suppressRowActivationAfterMenuDismissRef.current) {
      return;
    }
    if (hasOpenRowActionsMenuPopup()) {
      return;
    }
    if (isInteractiveTarget(event)) {
      return;
    }
    if (props.shouldIgnoreRowClick?.(rowModel.original, event)) {
      return;
    }
    props.onRowClick?.(rowModel.original);
  };

  const getRowKeyDownHandler = (rowModel: RowRenderModel<TData>) => {
    if (!rowModel.isClickable) {
      return undefined;
    }

    return (event: KeyboardEvent<HTMLTableRowElement>) => {
      if (event.key !== 'Enter' && event.key !== ' ') {
        return;
      }
      event.preventDefault();
      if (suppressRowActivationAfterMenuDismissRef.current) {
        return;
      }
      if (hasOpenRowActionsMenuPopup()) {
        return;
      }
      props.onRowClick?.(rowModel.original);
    };
  };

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
      if (!(event instanceof PointerEvent)) {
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
      if (!(event instanceof PointerEvent)) {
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

  useEffect(() => {
    if (!props.highlightedRowId) {
      return;
    }

    const resolvedRowId = props.highlightedRowId;
    const selector = `[data-row-id="${resolvedRowId}"]`;
    const highlightedRow =
      tableContainerRef.current?.querySelector<HTMLElement>(selector);

    highlightedRow?.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest'
    });
  }, [props.highlightVersion, props.highlightedRowId]);

  const emptyColSpan = Math.max(visibleColumnsCount, 1);
  const tableLayoutKey =
    renderedLeafColumns.map((column) => column.id).join('|') || 'empty';

  const tableContent = (
    <Table
      key={tableLayoutKey}
      ref={tableContainerRef}
      className="table-fixed"
      containerClassName={cn(
        'rounded-xl h-full overflow-y-auto overflow-x-auto',
        props.containerClassName
      )}
    >
      <colgroup>
        {renderedLeafColumns.map((column) => (
          <col
            key={column.id}
            style={{
              width: columnSizing.widths[column.id] ?? fallbackColumnWidth,
              minWidth: columnSizing.minWidths[column.id]
            }}
          />
        ))}
      </colgroup>
      <TableHeader
        className={cn(
          '[&_tr]:border-0 sticky top-0 z-10 bg-background-table-header',
          props.headerClassName
        )}
      >
        {headerRows.map((headerRow) => (
          <TableRow
            key={headerRow.id}
            className={cn(
              'bg-background-table-header border-b border-border-default/60 hover:bg-background-table-header',
              props.headerRowClassName
            )}
          >
            {headerRow.headers.map((headerModel) => {
              const baseClasses = cn(
                HEADER_BASE_CLASSES,
                headerModel.alignClasses.text,
                props.headerCellClassName,
                headerModel.canSort && 'p-0 cursor-pointer'
              );

              if (headerModel.isPlaceholder) {
                return (
                  <TableHead
                    key={headerModel.header.id}
                    className={baseClasses}
                    style={{
                      width: headerModel.width,
                      minWidth: headerModel.minWidth,
                      maxWidth: headerModel.width ?? headerModel.minWidth
                    }}
                  />
                );
              }

              const headerContent = (
                <DataTableHeaderContent
                  header={headerModel.header}
                  alignClasses={headerModel.alignClasses}
                />
              );

              if (headerModel.canDrag) {
                return (
                  <DraggableTableHeader
                    key={headerModel.header.id}
                    id={headerModel.header.column.id}
                    className={cn(
                      baseClasses,
                      'relative cursor-grab active:cursor-grabbing'
                    )}
                    style={{
                      width: headerModel.width,
                      minWidth: headerModel.minWidth,
                      maxWidth: headerModel.width ?? headerModel.minWidth
                    }}
                    ariaSort={headerModel.ariaSort}
                  >
                    {headerContent}
                  </DraggableTableHeader>
                );
              }

              return (
                <TableHead
                  key={headerModel.header.id}
                  className={baseClasses}
                  style={{
                    width: headerModel.width,
                    minWidth: headerModel.minWidth,
                    maxWidth: headerModel.width ?? headerModel.minWidth
                  }}
                  aria-sort={headerModel.ariaSort}
                >
                  {headerContent}
                </TableHead>
              );
            })}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody
        {...(props.suppressRowInteractions ? { inert: true as const } : {})}
      >
        {rowModels.length > 0 ? (
          rowModels.map((rowModel) => {
            const resolvedRowId = props.getRowId?.(rowModel.original);
            const isHighlighted =
              resolvedRowId !== undefined &&
              resolvedRowId === props.highlightedRowId;
            const rowActivationPress = rowModel.isClickable
              ? mouseImmediatePress.bindPress(
                  (event) =>
                    tryRowActivation(
                      rowModel,
                      event as
                        | MouseEvent<HTMLTableRowElement>
                        | PointerEvent<HTMLTableRowElement>
                    ),
                  (event) =>
                    !suppressRowActivationAfterMenuDismissRef.current &&
                    !hasOpenRowActionsMenuPopup() &&
                    !isInteractiveTarget({
                      target: event.target,
                      currentTarget: event.currentTarget as HTMLTableRowElement
                    }) &&
                    !(
                      props.shouldIgnoreRowClick?.(
                        rowModel.original,
                        event as PointerEvent<HTMLTableRowElement>
                      ) ?? false
                    )
                )
              : null;
            const rowElement = (
              <TableRow
                data-row-id={resolvedRowId}
                tabIndex={rowModel.isClickable ? 0 : undefined}
                aria-label={
                  rowModel.isClickable
                    ? t('common.dataTable.openRow')
                    : undefined
                }
                className={cn(
                  'min-h-[52px] h-13 border-b border-border-default/40 outline-none',
                  rowModel.isClickable && 'cursor-pointer',
                  isHighlighted &&
                    'animate-highlight-pulse shadow-[inset_3px_0_0_0_var(--accent-primary)] [&>td]:bg-primary/10 [&:hover>td]:bg-primary/10',
                  props.getRowClassName?.(rowModel.original)
                )}
                onClick={rowActivationPress?.onClick}
                onPointerDown={rowActivationPress?.onPointerDown}
                onPointerUp={rowActivationPress?.onPointerUp}
                onPointerCancel={rowActivationPress?.onPointerCancel}
                onKeyDown={getRowKeyDownHandler(rowModel)}
                onMouseEnter={() => props.onRowHover?.(rowModel.original)}
              >
                {rowModel.cells.map((cell) => {
                  const align = getColumnAlign(cell.column.columnDef.meta);
                  const alignClasses = getAlignClasses(align);
                  const width =
                    columnSizing.widths[cell.column.id] ?? fallbackColumnWidth;
                  const minWidth = columnSizing.minWidths[cell.column.id];
                  const maxWidth = width ?? minWidth;
                  const cellContent =
                    props.rowActions && cell.column.id === 'actions' ? (
                      <DataTableRowActionsCell
                        row={rowModel.original}
                        rowActions={props.rowActions}
                        actions={rowModel.rowActionItems}
                      />
                    ) : (
                      flexRender(cell.column.columnDef.cell, cell.getContext())
                    );

                  return (
                    <TableCell
                      key={cell.id}
                      className={cn(CELL_BASE_CLASSES, alignClasses.text)}
                      style={{ width, minWidth, maxWidth }}
                    >
                      {cellContent}
                    </TableCell>
                  );
                })}
              </TableRow>
            );

            return (
              <Fragment key={rowModel.id}>
                {rowModel.showContextMenu ? (
                  <ContextMenu>
                    <ContextMenuTrigger asChild>
                      {rowElement}
                    </ContextMenuTrigger>
                    <ContextMenuContent>
                      <DataTableRowContextMenuItems
                        row={rowModel.original}
                        actions={rowModel.rowActionItems}
                      />
                    </ContextMenuContent>
                  </ContextMenu>
                ) : (
                  rowElement
                )}
                {rowModel.isExpanded &&
                  rowModel.canExpand &&
                  props.renderExpandedRow?.(
                    rowModel.original,
                    visibleColumnsCount
                  )}
              </Fragment>
            );
          })
        ) : props.hideEmptyState ? null : (
          <tr className="hover:bg-transparent">
            <TableCell
              colSpan={emptyColSpan}
              className="py-8 md:py-12 text-center whitespace-normal max-w-none"
            >
              <Empty>
                <EmptyHeader>
                  {labels.icon && (
                    <EmptyMedia variant="icon">
                      <labels.icon className="size-5" />
                    </EmptyMedia>
                  )}
                  <EmptyTitle>{labels.title}</EmptyTitle>
                  {labels.description && (
                    <EmptyDescription>{labels.description}</EmptyDescription>
                  )}
                </EmptyHeader>
              </Empty>
            </TableCell>
          </tr>
        )}
      </TableBody>
    </Table>
  );

  if (!isDndEnabled) {
    return tableContent;
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onDragCancel={handleDragCancel}
      modifiers={[restrictToHorizontalAxis, restrictToParentElement]}
    >
      <SortableContext
        items={sortableColumnIds}
        strategy={horizontalListSortingStrategy}
      >
        {tableContent}
      </SortableContext>
    </DndContext>
  );
}
