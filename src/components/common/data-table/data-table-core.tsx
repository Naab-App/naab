import {
  CaretDownIcon,
  CaretUpDownIcon,
  CaretUpIcon
} from '@phosphor-icons/react';
import { type Header, flexRender } from '@tanstack/react-table';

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

interface DataTableCoreProps<TData> {
  dataTable: DataTableHook<TData>;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: React.ElementType;
  onRowClick?: (row: TData) => void;
  onRowHover?: (row: TData) => void;
}

interface SortIconProps<TData> {
  header: Header<TData, unknown>;
}

function SortIcon<TData>(props: SortIconProps<TData>) {
  const sorted = props.header.column.getIsSorted();
  if (!props.header.column.getCanSort()) {
    return null;
  }
  if (sorted === 'asc') {
    return <CaretUpIcon className="size-3.5" weight="bold" />;
  }
  if (sorted === 'desc') {
    return <CaretDownIcon className="size-3.5" weight="bold" />;
  }
  return <CaretUpDownIcon className="size-3.5 opacity-40" weight="bold" />;
}

type ColumnAlign = 'left' | 'center' | 'right';

function getColumnAlign(meta?: unknown): ColumnAlign {
  const align = (meta as { align?: ColumnAlign })?.align;
  if (align === 'center' || align === 'right') {
    return align;
  }
  return 'left';
}

function getAlignClasses(align: ColumnAlign) {
  if (align === 'center') {
    return { text: 'text-start xl:text-center', justify: 'justify-start xl:justify-center' };
  }
  if (align === 'right') {
    return { text: 'text-start xl:text-end', justify: 'justify-start xl:justify-end' };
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


  const visibleColumnsCount = isMobile
    ? table
      .getAllColumns()
      .filter((col) => !isHiddenOnMobile(col.columnDef.meta)).length
    : table.getAllColumns().length;

  return (
    <Table containerClassName="rounded-xl h-full overflow-y-auto scrollbar-hidden hover:scrollbar-visible">
      <TableHeader className="[&_tr]:border-0 sticky top-0 z-10 bg-background-table-header">
        {table.getHeaderGroups().map((headerGroup) => (
          <TableRow
            key={headerGroup.id}
            className="bg-background-table-header border-b border-border-default/60 hover:bg-background-table-header"
          >
            {filterHeaders(headerGroup.headers).map((header) => {
              const align = getColumnAlign(header.column.columnDef.meta);
              const alignClasses = getAlignClasses(align);

              return (
                <TableHead
                  key={header.id}
                  className={cn(
                    'font-medium text-text-table-header uppercase tracking-wider py-3 h-12.5',
                    alignClasses.text,
                    header.column.getCanSort() && 'cursor-pointer select-none'
                  )}
                  onClick={header.column.getToggleSortingHandler()}
                >
                  <div
                    className={cn(
                      'flex items-center gap-1.5 text-sm',
                      alignClasses.justify
                    )}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                    <SortIcon header={header} />
                  </div>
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
                const noTruncate = (cell.column.columnDef.meta as { noTruncate?: boolean })?.noTruncate;

                return (
                  <TableCell
                    key={cell.id}
                    className={cn(
                      'text-[15px] py-3',
                      alignClasses.text,
                      !noTruncate && 'max-w-0'
                    )}
                  >
                    <div className={cn(!noTruncate && 'truncate')}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </div>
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
              <Empty className="border-0 p-0 h-full min-h-32 md:min-h-40 flex items-center justify-center w-[calc(100vw-32px)] md:w-auto mx-auto">
                <EmptyHeader className="text-center mx-auto">
                  {EmptyIcon && (
                    <EmptyMedia variant="icon" className="mx-auto mb-2">
                      <EmptyIcon className="size-5" />
                    </EmptyMedia>
                  )}
                  <EmptyTitle className="text-base md:text-base">
                    {emptyTitle}
                  </EmptyTitle>
                  {props.emptyDescription && (
                    <EmptyDescription className="text-sm md:text-sm">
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
