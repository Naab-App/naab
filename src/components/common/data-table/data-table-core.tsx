import type { MouseEvent, ReactNode } from 'react';
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';

import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import {
  closestCenter,
  DndContext,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import {
  restrictToHorizontalAxis,
  restrictToParentElement
} from '@dnd-kit/modifiers';
import {
  horizontalListSortingStrategy,
  SortableContext
} from '@dnd-kit/sortable';
import { flexRender } from '@tanstack/react-table';

import type { DataTableRowActionsConfig } from '@/@types/common/data-table';
import { Button } from '@/components/ui/button';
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
import { useBreakpoint } from '@/hooks/common';
import type { DataTableHook } from '@/hooks/common/data-table';
import { cn } from '@/utils/common';

import { TruncateText } from '../truncate-text';
import { AnimatedSortIcon } from './animated-sort-icon';
import { DraggableTableHeader } from './draggable-table-header';
import {
  DataTableRowActionsCell,
  DataTableRowContextMenuItems,
  resolveDataTableRowActions,
  shouldShowDataTableRowContextMenu
} from './row-actions';

function isHiddenOnMobile(meta?: unknown): boolean {
  return Boolean((meta as { hideOnMobile?: boolean })?.hideOnMobile);
}

interface DataTableCoreProps<TData> {
  dataTable: DataTableHook<TData>;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: React.ElementType;
  onRowClick?: (row: TData) => void;
  isRowClickable?: (row: TData) => boolean;
  shouldIgnoreRowClick?: (
    row: TData,
    event: MouseEvent<HTMLTableRowElement>
  ) => boolean;
  getRowClassName?: (row: TData) => string;
  isRowExpanded?: (row: TData) => boolean;
  canExpand?: (row: TData) => boolean;
  renderExpandedRow?: (row: TData, colSpan: number) => ReactNode;
  onRowHover?: (row: TData) => void;
  onColumnReorder?: (activeId: string, overId: string) => void;
  rowActions?: DataTableRowActionsConfig<TData>;
}

type ColumnAlign = 'start';

function getColumnAlign(_meta?: unknown): ColumnAlign {
  return 'start';
}

const ALIGN_CLASSES = { text: 'text-start', justify: 'justify-start' } as const;

function getAlignClasses(_align: ColumnAlign) {
  return ALIGN_CLASSES;
}

const HEADER_BASE_CLASSES =
  'font-medium text-text-table-header uppercase tracking-wider py-3 h-12.5 max-w-none min-w-0 overflow-hidden text-ellipsis';
const SORT_TRANSITION_LOCK_FALLBACK_MS = 420;

export function DataTableCore<TData>(props: DataTableCoreProps<TData>) {
  const { isMobile } = useBreakpoint();
  const table = props.dataTable.table;
  const emptyTitle = props.emptyTitle || 'No results found';
  const EmptyIcon = props.emptyIcon;
  const sortLockTimeoutRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map()
  );
  const sortLockedColumnsRef = useRef<Set<string>>(new Set());
  const [, setSortLockVersion] = useState(0);

  const isDndEnabled = Boolean(props.onColumnReorder) && !isMobile;

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8
      }
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 300,
        tolerance: 5
      }
    })
  );

  const handleDragStart = useCallback((_event: DragStartEvent) => {
    document.body.style.cursor = 'grabbing';
  }, []);

  const handleDragEnd = useCallback(
    (event: DragEndEvent) => {
      document.body.style.cursor = '';
      const { active, over } = event;
      if (over && active.id !== over.id) {
        props.onColumnReorder?.(String(active.id), String(over.id));
      }
    },
    [props.onColumnReorder, props]
  );

  const handleDragCancel = useCallback(() => {
    document.body.style.cursor = '';
  }, []);

  useEffect(() => {
    return () => {
      for (const timeoutId of sortLockTimeoutRef.current.values()) {
        clearTimeout(timeoutId);
      }
      sortLockTimeoutRef.current.clear();
      sortLockedColumnsRef.current.clear();
    };
  }, []);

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

  const filterHeaders = <T,>(headers: T[]) => {
    if (!isMobile) return headers;
    return headers.filter(
      (header) =>
        !isHiddenOnMobile(
          (header as { column: { columnDef: { meta?: unknown } } }).column
            .columnDef.meta
        )
    );
  };

  const filterCells = <T,>(cells: T[]) => {
    if (!isMobile) return cells;
    return cells.filter(
      (cell) =>
        !isHiddenOnMobile(
          (cell as { column: { columnDef: { meta?: unknown } } }).column
            .columnDef.meta
        )
    );
  };

  const allLeafColumns = table.getAllLeafColumns();
  const renderedLeafColumns = isMobile
    ? allLeafColumns.filter((col) => !isHiddenOnMobile(col.columnDef.meta))
    : allLeafColumns;

  const sortableColumnIds = useMemo(
    () =>
      renderedLeafColumns
        .filter((col) => col.id !== 'actions')
        .map((col) => col.id),
    [renderedLeafColumns]
  );

  const columnSizing = useMemo(() => {
    if (renderedLeafColumns.length === 0) {
      return {
        widths: {} as Record<string, string>,
        minWidths: {} as Record<string, string>
      };
    }

    const ICON_ACTIONS_WIDTH = 100;
    const ACTIONS_WIDTH = 140;

    const isActionsCol = (col: (typeof renderedLeafColumns)[number]) =>
      col.id === 'actions';

    const isIconActions = (col: (typeof renderedLeafColumns)[number]) =>
      isActionsCol(col) &&
      typeof col.columnDef.header === 'string' &&
      col.columnDef.header.trim() === '';

    const getActionsFixedWidth = (
      col: (typeof renderedLeafColumns)[number]
    ) => {
      const metaWidth = (
        col.columnDef.meta as { actionsWidth?: number } | undefined
      )?.actionsWidth;
      if (
        typeof metaWidth === 'number' &&
        Number.isFinite(metaWidth) &&
        metaWidth > 0
      ) {
        return metaWidth;
      }

      const sharedActionsWidth = props.rowActions?.actionsColumnWidth;
      if (
        typeof sharedActionsWidth === 'number' &&
        Number.isFinite(sharedActionsWidth) &&
        sharedActionsWidth > 0
      ) {
        return sharedActionsWidth;
      }

      return isIconActions(col) ? ICON_ACTIONS_WIDTH : ACTIONS_WIDTH;
    };

    const totalFixedWidth = renderedLeafColumns
      .filter(isActionsCol)
      .reduce((sum, col) => sum + getActionsFixedWidth(col), 0);

    const dataColumns = renderedLeafColumns.filter((col) => !isActionsCol(col));

    const hasExplicitSizes = dataColumns.some((col) => {
      const size = (col.columnDef as { size?: number }).size;
      return typeof size === 'number' && Number.isFinite(size) && size > 0;
    });

    const getWeight = (
      col: (typeof renderedLeafColumns)[number],
      indexInData: number
    ) => {
      const align = getColumnAlign(col.columnDef.meta);
      const explicitSize = (col.columnDef as { size?: number }).size;

      if (hasExplicitSizes) {
        if (
          typeof explicitSize === 'number' &&
          Number.isFinite(explicitSize) &&
          explicitSize > 0
        ) {
          return explicitSize;
        }
        if (align === 'start') {
          return indexInData === 0 ? 220 : 180;
        }
        return 130;
      }

      const base = align === 'start' ? 2 : 1.25;
      return indexInData === 0 ? base + 0.5 : base;
    };

    const getMinWidth = (col: (typeof renderedLeafColumns)[number]) => {
      const metaMinWidth = (
        col.columnDef.meta as { minWidth?: number } | undefined
      )?.minWidth;
      if (
        typeof metaMinWidth === 'number' &&
        Number.isFinite(metaMinWidth) &&
        metaMinWidth > 0
      ) {
        return metaMinWidth;
      }

      const explicitSize = (col.columnDef as { size?: number }).size;
      if (
        typeof explicitSize === 'number' &&
        Number.isFinite(explicitSize) &&
        explicitSize > 0
      ) {
        return explicitSize;
      }

      const align = getColumnAlign(col.columnDef.meta);
      return align === 'start' ? 120 : 100;
    };

    const dataWeights = dataColumns.map(getWeight);
    const totalWeight = dataWeights.reduce((sum, w) => sum + w, 0) || 1;
    const dataPercents = dataWeights.map((w) => (w / totalWeight) * 100);

    const widths: Record<string, string> = {};
    const minWidths: Record<string, string> = {};

    for (const col of renderedLeafColumns) {
      if (isActionsCol(col)) {
        const fixedWidth = getActionsFixedWidth(col);
        widths[col.id] = `${fixedWidth}px`;
        minWidths[col.id] = `${fixedWidth}px`;
      }
    }

    for (let i = 0; i < dataColumns.length; i += 1) {
      const col = dataColumns[i];
      const pct = dataPercents[i] ?? 0;
      widths[col.id] =
        totalFixedWidth > 0
          ? `calc((100% - ${totalFixedWidth}px) * ${(pct / 100).toFixed(4)})`
          : `${pct.toFixed(3)}%`;
      minWidths[col.id] = `${getMinWidth(col)}px`;
    }

    return { widths, minWidths };
  }, [renderedLeafColumns, props.rowActions?.actionsColumnWidth]);

  const visibleColumnsCount = renderedLeafColumns.length;
  const fallbackColumnWidth =
    visibleColumnsCount > 0
      ? `${(100 / visibleColumnsCount).toFixed(3)}%`
      : undefined;

  const renderHeaderContent = (
    header: ReturnType<typeof table.getHeaderGroups>[number]['headers'][number],
    alignClasses: ReturnType<typeof getAlignClasses>
  ) => {
    const canSort = header.column.getCanSort();
    const sortState = header.column.getIsSorted();
    const headerContent = flexRender(
      header.column.columnDef.header,
      header.getContext()
    );
    const columnId = header.column.id;
    const isColumnSortTransitionLocked = isSortTransitionLocked(columnId);

    const sortIcon = (
      <AnimatedSortIcon
        direction={sortState}
        onTransitionComplete={() => {
          clearSortTransitionLock(columnId);
        }}
      />
    );
    const toggleSorting = header.column.getToggleSortingHandler();

    if (canSort) {
      return (
        <Button
          variant="ghost"
          size="sm"
          suffixIcon={sortIcon}
          className={cn(
            'gap-1.5 px-0 min-w-0 w-full hover:bg-transparent active:bg-transparent focus-visible:bg-transparent focus-visible:ring-0',
            alignClasses.justify
          )}
          onClick={(event) => {
            if (isColumnSortTransitionLocked) {
              event.preventDefault();
              return;
            }
            startSortTransitionLock(columnId);
            toggleSorting?.(event);
          }}
        >
          <TruncateText>{headerContent}</TruncateText>
        </Button>
      );
    }

    return (
      <div
        className={cn(
          'flex items-center gap-1.5 text-sm min-w-0 overflow-hidden text-ellipsis',
          alignClasses.justify
        )}
      >
        {headerContent}
      </div>
    );
  };

  const renderHeaderRow = (
    headerGroup: ReturnType<typeof table.getHeaderGroups>[number]
  ) => {
    const headers = filterHeaders(headerGroup.headers);

    return (
      <TableRow
        key={headerGroup.id}
        className="bg-background-table-header border-b border-border-default/60 hover:bg-background-table-header"
      >
        {headers.map((header) => {
          const align = getColumnAlign(header.column.columnDef.meta);
          const alignClasses = getAlignClasses(align);
          const isPlaceholder = header.isPlaceholder;
          const canSort = header.column.getCanSort();
          const sortState = header.column.getIsSorted();
          const width =
            columnSizing.widths[header.column.id] ?? fallbackColumnWidth;
          const minWidth = columnSizing.minWidths[header.column.id];
          const ariaSort: 'ascending' | 'descending' | 'none' | undefined =
            canSort
              ? sortState === 'asc'
                ? 'ascending'
                : sortState === 'desc'
                  ? 'descending'
                  : 'none'
              : undefined;

          const isActionsColumn = header.column.id === 'actions';
          const canDrag = isDndEnabled && !isActionsColumn && !isPlaceholder;

          if (isPlaceholder) {
            return (
              <TableHead
                key={header.id}
                className={cn(HEADER_BASE_CLASSES, alignClasses.text)}
                style={{ width, minWidth }}
              />
            );
          }

          if (canDrag) {
            return (
              <DraggableTableHeader
                key={header.id}
                id={header.column.id}
                className={cn(
                  HEADER_BASE_CLASSES,
                  alignClasses.text,
                  'relative cursor-grab active:cursor-grabbing'
                )}
                style={{ width, minWidth }}
                ariaSort={ariaSort}
              >
                {renderHeaderContent(header, alignClasses)}
              </DraggableTableHeader>
            );
          }

          return (
            <TableHead
              key={header.id}
              className={cn(HEADER_BASE_CLASSES, alignClasses.text)}
              style={{ width, minWidth }}
              aria-sort={ariaSort}
            >
              {renderHeaderContent(header, alignClasses)}
            </TableHead>
          );
        })}
      </TableRow>
    );
  };

  const tableContent = (
    <Table
      className="table-fixed"
      containerClassName="rounded-xl h-full overflow-y-auto scrollbar-hidden hover:scrollbar-visible"
    >
      <colgroup>
        {renderedLeafColumns.map((col) => (
          <col
            key={col.id}
            style={{
              width: columnSizing.widths[col.id] ?? fallbackColumnWidth,
              minWidth: columnSizing.minWidths[col.id]
            }}
          />
        ))}
      </colgroup>
      <TableHeader className="[&_tr]:border-0 sticky top-0 z-10 bg-background-table-header">
        {table.getHeaderGroups().map(renderHeaderRow)}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.length > 0 ? (
          table.getRowModel().rows.map((row) => {
            const isClickable =
              Boolean(props.onRowClick) &&
              (props.isRowClickable?.(row.original) ?? true);
            const isExpanded = props.isRowExpanded?.(row.original) ?? false;
            const canExpand = props.canExpand?.(row.original) ?? true;
            const rowActionItems = resolveDataTableRowActions(
              row.original,
              props.rowActions
            );
            const showRowContextMenu = shouldShowDataTableRowContextMenu(
              props.rowActions,
              rowActionItems
            );

            const handleRowClick = (event: MouseEvent<HTMLTableRowElement>) => {
              if (!isClickable) {
                return;
              }
              if (props.shouldIgnoreRowClick?.(row.original, event)) {
                return;
              }
              props.onRowClick?.(row.original);
            };

            const rowElement = (
              <TableRow
                className={cn(
                  'min-h-[52px] h-13 border-b border-border-default/40 outline-none',
                  isClickable && 'cursor-pointer',
                  props.getRowClassName?.(row.original)
                )}
                onClick={isClickable ? handleRowClick : undefined}
                onMouseEnter={() => props.onRowHover?.(row.original)}
              >
                {filterCells(row.getVisibleCells()).map((cell) => {
                  const align = getColumnAlign(cell.column.columnDef.meta);
                  const alignClasses = getAlignClasses(align);
                  const width =
                    columnSizing.widths[cell.column.id] ?? fallbackColumnWidth;
                  const minWidth = columnSizing.minWidths[cell.column.id];
                  const rowActionsConfig = props.rowActions;
                  const cellContent =
                    rowActionsConfig && cell.column.id === 'actions' ? (
                      <DataTableRowActionsCell
                        row={row.original}
                        rowActions={rowActionsConfig}
                        actions={rowActionItems}
                      />
                    ) : (
                      flexRender(cell.column.columnDef.cell, cell.getContext())
                    );

                  return (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        'text-[15px] py-3',
                        alignClasses.text,
                        'max-w-none min-w-0 overflow-hidden text-ellipsis',
                        '*:min-w-0 *:max-w-full',
                        '**:min-w-0 **:max-w-full',
                        '[&_span]:truncate [&_p]:truncate [&_a]:truncate [&_button]:truncate'
                      )}
                      style={{ width, minWidth }}
                    >
                      {cellContent}
                    </TableCell>
                  );
                })}
              </TableRow>
            );

            return (
              <Fragment key={row.id}>
                {showRowContextMenu ? (
                  <ContextMenu>
                    <ContextMenuTrigger asChild>
                      {rowElement}
                    </ContextMenuTrigger>
                    <ContextMenuContent>
                      <DataTableRowContextMenuItems
                        row={row.original}
                        actions={rowActionItems}
                      />
                    </ContextMenuContent>
                  </ContextMenu>
                ) : (
                  rowElement
                )}
                {isExpanded &&
                  canExpand &&
                  props.renderExpandedRow?.(row.original, visibleColumnsCount)}
              </Fragment>
            );
          })
        ) : (
          <tr className="hover:bg-transparent">
            <TableCell
              colSpan={visibleColumnsCount}
              className="py-8 md:py-12 sticky start-0 w-screen md:w-auto"
            >
              <Empty>
                <EmptyHeader>
                  {EmptyIcon && (
                    <EmptyMedia variant="icon">
                      <EmptyIcon className="size-5" />
                    </EmptyMedia>
                  )}
                  <EmptyTitle>{emptyTitle}</EmptyTitle>
                  {props.emptyDescription && (
                    <EmptyDescription>
                      {props.emptyDescription}
                    </EmptyDescription>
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
