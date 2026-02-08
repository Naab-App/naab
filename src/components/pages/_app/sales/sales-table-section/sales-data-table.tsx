import { Fragment, useCallback, useMemo } from 'react';

import {
  DndContext,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors
} from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { restrictToHorizontalAxis } from '@dnd-kit/modifiers';
import {
  SortableContext,
  horizontalListSortingStrategy
} from '@dnd-kit/sortable';
import {
  CaretDownIcon,
  CaretUpDownIcon,
  CaretUpIcon
} from '@phosphor-icons/react';
import { flexRender } from '@tanstack/react-table';

import { InvoicePaymentsExpansionRow } from './invoice-payments-expansion-row';
import type { InvoiceListItem } from '@/api/invoices/types';
import { TruncateText } from '@/components/common';
import { DraggableTableHeader } from '@/components/common/data-table/draggable-table-header';
import { Button } from '@/components/ui/button';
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

function isHiddenOnMobile(meta?: unknown): boolean {
  return Boolean((meta as { hideOnMobile?: boolean })?.hideOnMobile);
}

interface SalesDataTableProps {
  dataTable: DataTableHook<InvoiceListItem>;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: React.ElementType;
  onRowClick?: (row: InvoiceListItem) => void;
  isRowExpanded: (rowId: string) => boolean;
  canExpand: (invoice: InvoiceListItem) => boolean;
  onColumnReorder?: (activeId: string, overId: string) => void;
}

type ColumnAlign = 'start' | 'center' | 'end';

type ColumnAlignMeta = ColumnAlign | 'left' | 'right';

function getColumnAlign(meta?: unknown): ColumnAlign {
  const align = (meta as { align?: ColumnAlignMeta })?.align;
  if (align === 'center') return 'center';
  if (align === 'right' || align === 'end') return 'end';
  return 'start';
}

function getAlignClasses(align: ColumnAlign) {
  if (align === 'center') {
    return { text: 'text-center', justify: 'justify-center' };
  }

  if (align === 'end') {
    return { text: 'text-end', justify: 'justify-end' };
  }

  return { text: 'text-start', justify: 'justify-start' };
}

const HEADER_BASE_CLASSES =
  'font-medium text-text-table-header uppercase tracking-wider py-3 h-12.5 max-w-none min-w-0 overflow-hidden text-ellipsis';

export function SalesDataTable(props: SalesDataTableProps) {
  const { isMobile } = useBreakpoint();
  const table = props.dataTable.table;
  const emptyTitle = props.emptyTitle || 'No results found';
  const EmptyIcon = props.emptyIcon;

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
    [props.onColumnReorder]
  );

  const handleDragCancel = useCallback(() => {
    document.body.style.cursor = '';
  }, []);

  const handleRowClick = (row: InvoiceListItem, event: React.MouseEvent) => {
    if (row.status === 'cancelled') return;

    const target = event.target as HTMLElement;
    const isButton = target.closest('button') !== null;
    if (isButton) {
      return;
    }
    props.onRowClick?.(row);
  };

  const isRowClickable = (invoice: InvoiceListItem) => {
    return props.onRowClick && invoice.status !== 'cancelled';
  };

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

    const hasExplicitSizes = renderedLeafColumns.some((col) => {
      const size = (col.columnDef as { size?: number }).size;
      return typeof size === 'number' && Number.isFinite(size) && size > 0;
    });

    const getWeight = (
      col: (typeof renderedLeafColumns)[number],
      index: number
    ) => {
      const align = getColumnAlign(col.columnDef.meta);
      const colId = col.id;
      const explicitSize = (col.columnDef as { size?: number }).size;
      const isIconActionsColumn =
        colId === 'actions' &&
        typeof col.columnDef.header === 'string' &&
        col.columnDef.header.trim() === '';

      if (hasExplicitSizes) {
        if (
          typeof explicitSize === 'number' &&
          Number.isFinite(explicitSize) &&
          explicitSize > 0
        ) {
          return explicitSize;
        }

        if (colId === 'actions') {
          return isIconActionsColumn ? 55 : 140;
        }

        if (align === 'start') {
          return index === 0 ? 220 : 180;
        }

        return 130;
      }

      if (colId === 'actions') {
        return isIconActionsColumn ? 0.4 : 1.5;
      }

      const base = align === 'start' ? 2 : 1.25;
      return index === 0 ? base + 0.5 : base;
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

      if (col.id === 'actions') {
        return 100;
      }

      return align === 'start' ? 120 : 100;
    };

    const weights = renderedLeafColumns.map(getWeight);
    const totalWeight = weights.reduce((sum, w) => sum + w, 0) || 1;

    const rawPercents = weights.map((w) => (w / totalWeight) * 100);
    const percents = [...rawPercents];

    const actionsIndex = renderedLeafColumns.findIndex(
      (col) => col.id === 'actions'
    );
    if (actionsIndex !== -1) {
      const actionsCol = renderedLeafColumns[actionsIndex];
      const isIconActionsColumn =
        typeof actionsCol.columnDef.header === 'string' &&
        actionsCol.columnDef.header.trim() === '';

      const minPct = isIconActionsColumn ? 6 : 10;
      const maxPct = isIconActionsColumn ? 9 : 18;

      const currentPct = percents[actionsIndex] ?? 0;
      const clampedPct = Math.max(minPct, Math.min(maxPct, currentPct));

      if (Math.abs(clampedPct - currentPct) > 0.001) {
        percents[actionsIndex] = clampedPct;

        const remainingBefore = 100 - currentPct;
        const remainingAfter = 100 - clampedPct;

        const scale =
          remainingBefore > 0 ? remainingAfter / remainingBefore : 1;
        for (let i = 0; i < percents.length; i += 1) {
          if (i === actionsIndex) continue;
          percents[i] = (percents[i] ?? 0) * scale;
        }
      }
    }

    const widths: Record<string, string> = {};
    const minWidths: Record<string, string> = {};
    for (let i = 0; i < renderedLeafColumns.length; i += 1) {
      const col = renderedLeafColumns[i];
      widths[col.id] = `${(percents[i] ?? 0).toFixed(3)}%`;
      minWidths[col.id] = `${getMinWidth(col)}px`;
    }

    return { widths, minWidths };
  }, [renderedLeafColumns]);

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

    const sortIcon =
      sortState === 'asc' ? (
        <CaretUpIcon className="size-4 text-text-primary" weight="bold" />
      ) : sortState === 'desc' ? (
        <CaretDownIcon className="size-4 text-text-primary" weight="bold" />
      ) : (
        <CaretUpDownIcon
          className="size-4 text-text-tertiary/70"
          weight="bold"
        />
      );

    if (canSort) {
      return (
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            'gap-1.5 px-0 min-w-0 w-full hover:bg-transparent active:bg-transparent focus-visible:bg-transparent focus-visible:ring-0',
            alignClasses.justify
          )}
          onClick={header.column.getToggleSortingHandler()}
        >
          <TruncateText>{headerContent}</TruncateText>
          {sortIcon}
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
            const invoice = row.original;
            const isExpanded = props.isRowExpanded(invoice.id);

            return (
              <Fragment key={row.id}>
                <TableRow
                  className={cn(
                    'border-b border-border-default/40 hover:bg-background-surface/30',
                    isRowClickable(invoice) && 'cursor-pointer',
                    !isRowClickable(invoice) &&
                      invoice.status === 'cancelled' &&
                      'opacity-60',
                    isExpanded && 'bg-background-surface/20'
                  )}
                  onClick={(event) => handleRowClick(row.original, event)}
                >
                  {filterCells(row.getVisibleCells()).map((cell) => {
                    const align = getColumnAlign(cell.column.columnDef.meta);
                    const alignClasses = getAlignClasses(align);
                    const width =
                      columnSizing.widths[cell.column.id] ??
                      fallbackColumnWidth;
                    const cellMinWidth =
                      columnSizing.minWidths[cell.column.id];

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
                        style={{ width, minWidth: cellMinWidth }}
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
                {isExpanded && props.canExpand(invoice) && (
                  <InvoicePaymentsExpansionRow
                    payments={invoice.payments}
                    colSpan={visibleColumnsCount}
                    invoiceId={invoice.id}
                  />
                )}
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
      modifiers={[restrictToHorizontalAxis]}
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
