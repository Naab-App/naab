import { useMemo } from 'react';

import { flexRender } from '@tanstack/react-table';
import { CaretDownIcon, CaretUpDownIcon, CaretUpIcon } from '@phosphor-icons/react';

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
import { TruncateText } from '../truncate-text';

function isHiddenOnMobile(meta?: unknown): boolean {
  return Boolean((meta as { hideOnMobile?: boolean })?.hideOnMobile);
}

interface DataTableCoreProps<TData> {
  dataTable: DataTableHook<TData>;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: React.ElementType;
  onRowClick?: (row: TData) => void;
  onRowHover?: (row: TData) => void;
}

type ColumnAlign = 'left' | 'center' | 'right';

type ColumnAlignMeta = ColumnAlign | 'end';

function getColumnAlign(meta?: unknown): ColumnAlign {
  const align = (meta as { align?: ColumnAlignMeta })?.align;

  if (align === 'center') {
    return 'center';
  }

  // Some tables use `end` instead of `right`.
  if (align === 'right' || align === 'end') {
    return 'right';
  }

  return 'left';
}

function getAlignClasses(align: ColumnAlign) {
  if (align === 'center') {
    return {
      text: 'text-center',
      justify: 'justify-center'
    };
  }
  if (align === 'right') {
    return {
      text: 'text-end',
      justify: 'justify-end'
    };
  }
  return { text: 'text-start', justify: 'justify-start' };
}

export function DataTableCore<TData>(props: DataTableCoreProps<TData>) {
  const { isMobile } = useBreakpoint();
  const table = props.dataTable.table;
  const emptyTitle = props.emptyTitle || 'No results found';
  const EmptyIcon = props.emptyIcon;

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

      // If some columns have explicit `size`, treat them as relative weights.
      // This gives stable percentages while still allowing callers to tune.
      if (hasExplicitSizes) {
        if (
          typeof explicitSize === 'number' &&
          Number.isFinite(explicitSize) &&
          explicitSize > 0
        ) {
          return explicitSize;
        }

        if (colId === 'actions') {
          // Icon-only actions columns should be compact.
          return isIconActionsColumn ? 55 : 140;
        }

        if (align === 'left') {
          return index === 0 ? 220 : 180;
        }

        return 130;
      }

      // Pure percentage-based weighting fallback.
      if (colId === 'actions') {
        // Icon-only actions columns should be compact.
        return isIconActionsColumn ? 0.4 : 1.5;
      }

      // Text columns should generally be wider than numeric / status columns.
      const base = align === 'left' ? 2 : 1.25;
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

      return align === 'left' ? 120 : 100;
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

  return (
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
        {table.getHeaderGroups().map((headerGroup) => (
          <TableRow
            key={headerGroup.id}
            className="bg-background-table-header border-b border-border-default/60 hover:bg-background-table-header"
          >
            {filterHeaders(headerGroup.headers).map((header) => {
              const align = getColumnAlign(header.column.columnDef.meta);
              const alignClasses = getAlignClasses(align);
              const isPlaceholder = header.isPlaceholder;
              const canSort = header.column.getCanSort();
              const sortState = header.column.getIsSorted();
              const width =
                columnSizing.widths[header.column.id] ?? fallbackColumnWidth;
              const minWidth = columnSizing.minWidths[header.column.id];
              const ariaSort =
                sortState === 'asc'
                  ? 'ascending'
                  : sortState === 'desc'
                    ? 'descending'
                    : 'none';
              const headerContent = flexRender(
                header.column.columnDef.header,
                header.getContext()
              );
              const sortIcon = sortState === 'asc'
                ? (
                  <CaretUpIcon className="size-4 text-text-primary" weight="bold" />
                )
                : sortState === 'desc'
                  ? (
                    <CaretDownIcon className="size-4 text-text-primary" weight="bold" />
                  )
                  : (
                    <CaretUpDownIcon className="size-4 text-text-tertiary/70" weight="bold" />
                  );

              if (isPlaceholder) {
                return (
                  <TableHead
                    key={header.id}
                    className={cn(
                      'font-medium text-text-table-header uppercase tracking-wider py-3 h-12.5',
                      alignClasses.text,
                      'max-w-none min-w-0 overflow-hidden text-ellipsis'
                    )}
                    style={{ width, minWidth }}
                  />
                );
              }

              return (
                <TableHead
                  key={header.id}
                  className={cn(
                    'font-medium text-text-table-header uppercase tracking-wider py-3 h-12.5',
                    alignClasses.text,
                    'max-w-none min-w-0 overflow-hidden text-ellipsis'
                  )}
                  style={{ width, minWidth }}
                  aria-sort={canSort ? ariaSort : undefined}
                >
                  {canSort ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      className={cn(
                        'gap-1.5 px-0 min-w-0 w-full hover:bg-transparent',
                        alignClasses.justify
                      )}
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      <TruncateText>{headerContent}</TruncateText>
                      {sortIcon}
                    </Button>
                  ) : (
                    <div
                      className={cn(
                        'flex items-center gap-1.5 text-sm min-w-0 overflow-hidden text-ellipsis',
                        alignClasses.justify
                      )}
                    >
                      {headerContent}
                    </div>
                  )}
                </TableHead>
              );
            })}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {table.getRowModel().rows.length > 0 ? (
          table.getRowModel().rows.map((row) => (
            <TableRow
              key={row.id}
              className={cn(
                'border-b border-border-default/40 hover:bg-background-surface/30',
                props.onRowClick && 'cursor-pointer'
              )}
              onClick={() => props.onRowClick?.(row.original)}
              onMouseEnter={() => props.onRowHover?.(row.original)}
            >
              {filterCells(row.getVisibleCells()).map((cell) => {
                const align = getColumnAlign(cell.column.columnDef.meta);
                const alignClasses = getAlignClasses(align);
                const width =
                  columnSizing.widths[cell.column.id] ?? fallbackColumnWidth;
                const minWidth = columnSizing.minWidths[cell.column.id];

                return (
                  <TableCell
                    key={cell.id}
                    className={cn(
                      'text-[15px] py-3',
                      alignClasses.text,
                      'max-w-none min-w-0 overflow-hidden text-ellipsis',
                      '[&>*]:min-w-0 [&>*]:max-w-full',
                      '[&_*]:min-w-0 [&_*]:max-w-full',
                      '[&_span]:truncate [&_p]:truncate [&_a]:truncate [&_button]:truncate'
                    )}
                    style={{ width, minWidth }}
                  >
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                );
              })}
            </TableRow>
          ))
        ) : (
          <tr className="hover:bg-transparent">
            <TableCell
              colSpan={visibleColumnsCount}
              className="py-8 md:py-12 sticky left-0 w-screen md:w-auto"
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
}
