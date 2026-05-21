import type { KeyboardEvent, MouseEvent, PointerEvent, ReactNode } from 'react';
import { Fragment, memo, useEffect, useMemo, useRef } from 'react';
import type {
  DataTableCoreProps as DataTableCorePropsType,
  RowRenderModel
} from '@/@types/common/components/data-table/data-table-core';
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
import {
  buildHeaderRenderModel,
  buildRowRenderModel,
  getAlignClasses,
  getColumnAlign,
  resolveDataTableEmptyState,
  shouldActivateDataTableRow,
  shouldActivateDataTableRowFromKeyboard,
  shouldPrepareDataTableRowActivation,
  useDataTableCoreLogic,
  useDataTableRowMenuDismissSuppression
} from './data-table-core.logic';
import { DataTableHeaderContent } from './data-table-header-content';
import { DraggableTableHeader } from './draggable-table-header';
import { DataTableRowActionsCell } from '@/components/common/data-table/data-table-row-actions-cell/data-table-row-actions-cell';
import { DataTableRowContextMenuItems } from '@/components/common/data-table/data-table-row-actions-cell/data-table-row-context-menu-items';
import { TruncateText } from '@/components/common/truncate-text';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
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
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
import { usePermissions } from '@/hooks/common/permissions';
import { cn } from '@/utils/common/cn';

export type { DataTableCoreProps } from '@/@types/common/components/data-table/data-table-core';

const HEADER_BASE_CLASSES =
  'font-medium text-text-table-header uppercase tracking-wider py-3 h-12.5 max-w-none min-w-0 overflow-hidden text-ellipsis';
const CELL_BASE_CLASSES =
  'text-[15px] py-3 max-w-none min-w-0 overflow-hidden text-ellipsis *:min-w-0 *:max-w-full **:min-w-0 **:max-w-full [&_span]:truncate [&_p]:truncate [&_a]:truncate [&_button]:truncate';
const DEFAULT_HIGHLIGHTED_ROW_CLASS_NAME =
  '[&>td]:bg-primary/10 [&:hover>td]:bg-primary/10';
const DATA_TABLE_SELECTION_COL_CLASS = 'data-table-selection-col';
const DATA_TABLE_SELECTION_CELL_CLASS = 'data-table-selection-cell';

function isPrimitiveTextNode(content: ReactNode): content is string | number {
  return typeof content === 'string' || typeof content === 'number';
}

function renderTruncatedDataTableText(content: ReactNode): ReactNode {
  if (isPrimitiveTextNode(content)) {
    return <TruncateText className="text-inherit">{content}</TruncateText>;
  }

  if (Array.isArray(content)) {
    return content.map((child, index) => (
      <Fragment key={index}>{renderTruncatedDataTableText(child)}</Fragment>
    ));
  }

  return content;
}

function DataTableCoreComponent<TData>(props: DataTableCorePropsType<TData>) {
  const mouseImmediatePress = useMouseImmediatePress();
  const permissions = usePermissions();
  const table = props.dataTable.table;
  const tableContainerRef = useRef<HTMLDivElement | null>(null);
  const dataTableRowMenuDismissSuppression =
    useDataTableRowMenuDismissSuppression();
  const labels = useMemo(
    () =>
      resolveDataTableEmptyState(
        {
          emptyTitle: props.labels?.emptyTitle ?? props.emptyTitle,
          emptyDescription:
            props.labels?.emptyDescription ?? props.emptyDescription,
          criteriaEmptyTitle:
            props.labels?.criteriaEmptyTitle ?? props.criteriaEmptyTitle,
          criteriaEmptyDescription:
            props.labels?.criteriaEmptyDescription ??
            props.criteriaEmptyDescription,
          errorTitle: props.labels?.errorTitle ?? props.errorTitle,
          errorDescription:
            props.labels?.errorDescription ?? props.errorDescription,
          retryLabel: props.labels?.retryLabel ?? props.retryLabel,
          emptyIcon: props.labels?.emptyIcon ?? props.emptyIcon
        },
        {
          isSourceEmpty: props.isSourceEmpty,
          emptyStateKind: props.emptyStateKind
        }
      ),
    [
      props.criteriaEmptyDescription,
      props.criteriaEmptyTitle,
      props.emptyDescription,
      props.emptyStateKind,
      props.emptyIcon,
      props.emptyTitle,
      props.errorDescription,
      props.errorTitle,
      props.isSourceEmpty,
      props.labels?.criteriaEmptyDescription,
      props.labels?.criteriaEmptyTitle,
      props.labels?.emptyDescription,
      props.labels?.emptyIcon,
      props.labels?.emptyTitle,
      props.labels?.errorDescription,
      props.labels?.errorTitle,
      props.labels?.retryLabel,
      props.retryLabel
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
    isMobile,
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
      permissionData: permissions.permissionsData,
      isPermissionsReady: permissions.isPermissionsReady,
      filterCells,
      onRowClick: props.onRowClick,
      isRowClickable: props.isRowClickable,
      isRowExpanded: props.isRowExpanded,
      canExpand: props.canExpand
    })
  );
  const hasSelection = Boolean(props.selection);
  const selectableRowModels = hasSelection
    ? rowModels.filter(
        (rowModel) =>
          props.selection?.isRowSelectable?.(rowModel.original) ?? true
      )
    : [];
  const hasSelectableRows = selectableRowModels.length > 0;
  const headerCheckboxChecked = props.selection?.isAllVisibleRowsSelected
    ? true
    : props.selection?.isSomeVisibleRowsSelected
      ? 'indeterminate'
      : false;
  const visibleColumnsWithSelection =
    visibleColumnsCount + (hasSelection ? 1 : 0);

  const tryRowActivation = (
    rowModel: RowRenderModel<TData>,
    event: MouseEvent<HTMLTableRowElement> | PointerEvent<HTMLTableRowElement>
  ) => {
    if (
      !shouldActivateDataTableRow(rowModel, event, {
        suppressRowActivationAfterMenuDismissRef:
          dataTableRowMenuDismissSuppression,
        shouldIgnoreRowClick: props.shouldIgnoreRowClick
      })
    ) {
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
      if (
        !shouldActivateDataTableRowFromKeyboard(rowModel, {
          suppressRowActivationAfterMenuDismissRef:
            dataTableRowMenuDismissSuppression
        })
      ) {
        return;
      }
      props.onRowClick?.(rowModel.original);
    };
  };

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

  const emptyColSpan = Math.max(visibleColumnsWithSelection, 1);
  const tableLayoutKey = `${hasSelection ? 'selection|' : ''}${
    renderedLeafColumns.map((column) => column.id).join('|') || 'empty'
  }`;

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
        {hasSelection && (
          <col className={DATA_TABLE_SELECTION_COL_CLASS} width={30} />
        )}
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
          isMobile && 'touch-pan-x touch-pan-y',
          props.headerClassName
        )}
      >
        {headerRows.map((headerRow, headerRowIndex) => (
          <TableRow
            key={headerRow.id}
            className={cn(
              'bg-background-table-header border-b border-border-default/60 hover:bg-background-table-header',
              props.headerRowClassName
            )}
          >
            {hasSelection && headerRowIndex === 0 && (
              <th
                data-slot="table-head"
                rowSpan={headerRows.length}
                className={cn(
                  'text-foreground align-middle font-medium whitespace-nowrap',
                  DATA_TABLE_SELECTION_CELL_CLASS,
                  'h-12.5 text-center',
                  props.headerCellClassName
                )}
              >
                <div className="flex min-w-0 w-full items-center justify-center">
                  <Checkbox
                    checked={headerCheckboxChecked}
                    disabled={!hasSelectableRows}
                    onCheckedChange={(checked) =>
                      props.selection?.onToggleAllVisibleRows(checked === true)
                    }
                  />
                </div>
              </th>
            )}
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
                    columnSort={headerModel.columnSort}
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
                  data-sort={headerModel.columnSort}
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
                    shouldPrepareDataTableRowActivation(
                      rowModel,
                      event as PointerEvent<HTMLTableRowElement>,
                      {
                        suppressRowActivationAfterMenuDismissRef:
                          dataTableRowMenuDismissSuppression,
                        shouldIgnoreRowClick: props.shouldIgnoreRowClick
                      }
                    )
                )
              : null;
            const rowElement = (
              <TableRow
                data-row-id={resolvedRowId}
                data-state={
                  props.selection?.isRowSelected(rowModel.original)
                    ? 'selected'
                    : undefined
                }
                tabIndex={rowModel.isClickable ? 0 : undefined}
                className={cn(
                  'min-h-[52px] h-13 border-b border-border-default/40 outline-none',
                  '[&:has([data-row-actions-menu-trigger][data-popup-open])>td]:bg-secondary-hover/30',
                  rowModel.isClickable && 'cursor-pointer',
                  isHighlighted &&
                    (props.highlightedRowClassName ??
                      DEFAULT_HIGHLIGHTED_ROW_CLASS_NAME),
                  isHighlighted &&
                    props.suppressHighlightedRowTransition &&
                    '[&>td]:!transition-none',
                  props.getRowClassName?.(rowModel.original)
                )}
                onClick={rowActivationPress?.onClick}
                onPointerDown={rowActivationPress?.onPointerDown}
                onPointerUp={rowActivationPress?.onPointerUp}
                onPointerCancel={rowActivationPress?.onPointerCancel}
                onKeyDown={getRowKeyDownHandler(rowModel)}
                onMouseEnter={() => props.onRowHover?.(rowModel.original)}
              >
                {props.selection && (
                  <td
                    data-slot="table-cell"
                    className={cn(
                      'align-middle whitespace-nowrap transition-colors',
                      CELL_BASE_CLASSES,
                      DATA_TABLE_SELECTION_CELL_CLASS,
                      'text-center'
                    )}
                  >
                    <div className="flex min-w-0 w-full items-center justify-center">
                      <Checkbox
                        checked={props.selection.isRowSelected(
                          rowModel.original
                        )}
                        disabled={
                          props.selection.isRowSelectable(rowModel.original) ===
                          false
                        }
                        onCheckedChange={(checked) =>
                          props.selection?.onToggleRow(
                            rowModel.original,
                            checked === true
                          )
                        }
                      />
                    </div>
                  </td>
                )}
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
                      renderTruncatedDataTableText(
                        flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )
                      )
                    );

                  return (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        CELL_BASE_CLASSES,
                        alignClasses.text,
                        cell.column.id === 'actions' && 'px-1 py-1'
                      )}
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
                    visibleColumnsWithSelection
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
                  <EmptyTitle>
                    <TruncateText className="text-inherit">
                      {labels.title}
                    </TruncateText>
                  </EmptyTitle>
                  {labels.description && (
                    <EmptyDescription>
                      <TruncateText className="text-inherit">
                        {labels.description}
                      </TruncateText>
                    </EmptyDescription>
                  )}
                </EmptyHeader>
                {labels.retryLabel && props.onRetry && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={props.onRetry}
                  >
                    {labels.retryLabel}
                  </Button>
                )}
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

function areDataTableCorePropsEqual<TData>(
  previous: DataTableCorePropsType<TData>,
  next: DataTableCorePropsType<TData>
): boolean {
  return (
    previous.dataTable.table === next.dataTable.table &&
    previous.dataTable.tableRenderState === next.dataTable.tableRenderState &&
    previous.containerClassName === next.containerClassName &&
    previous.headerClassName === next.headerClassName &&
    previous.headerRowClassName === next.headerRowClassName &&
    previous.headerCellClassName === next.headerCellClassName &&
    previous.labels === next.labels &&
    previous.isSourceEmpty === next.isSourceEmpty &&
    previous.emptyStateKind === next.emptyStateKind &&
    previous.emptyTitle === next.emptyTitle &&
    previous.emptyDescription === next.emptyDescription &&
    previous.criteriaEmptyTitle === next.criteriaEmptyTitle &&
    previous.criteriaEmptyDescription === next.criteriaEmptyDescription &&
    previous.errorTitle === next.errorTitle &&
    previous.errorDescription === next.errorDescription &&
    previous.retryLabel === next.retryLabel &&
    previous.emptyIcon === next.emptyIcon &&
    previous.onRetry === next.onRetry &&
    previous.onRowClick === next.onRowClick &&
    previous.isRowClickable === next.isRowClickable &&
    previous.shouldIgnoreRowClick === next.shouldIgnoreRowClick &&
    previous.getRowClassName === next.getRowClassName &&
    previous.isRowExpanded === next.isRowExpanded &&
    previous.canExpand === next.canExpand &&
    previous.renderExpandedRow === next.renderExpandedRow &&
    previous.onRowHover === next.onRowHover &&
    previous.onColumnReorder === next.onColumnReorder &&
    previous.selection === next.selection &&
    previous.rowActions === next.rowActions &&
    previous.hideEmptyState === next.hideEmptyState &&
    previous.suppressRowInteractions === next.suppressRowInteractions &&
    previous.highlightedRowId === next.highlightedRowId &&
    previous.highlightedRowClassName === next.highlightedRowClassName &&
    previous.suppressHighlightedRowTransition ===
      next.suppressHighlightedRowTransition &&
    previous.highlightVersion === next.highlightVersion &&
    previous.getRowId === next.getRowId
  );
}

export const DataTableCore = memo(
  DataTableCoreComponent,
  areDataTableCorePropsEqual
) as typeof DataTableCoreComponent;
