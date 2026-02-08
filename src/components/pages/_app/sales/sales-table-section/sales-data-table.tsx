import { Fragment } from 'react';

import {
  CaretDownIcon,
  CaretUpDownIcon,
  CaretUpIcon
} from '@phosphor-icons/react';
import { flexRender } from '@tanstack/react-table';

import { InvoicePaymentsExpansionRow } from './invoice-payments-expansion-row';
import type { InvoiceListItem } from '@/api/invoices/types';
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
import { TruncateText } from '@/components/common';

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

export function SalesDataTable(props: SalesDataTableProps) {
  const { isMobile } = useBreakpoint();
  const table = props.dataTable.table;
  const emptyTitle = props.emptyTitle || 'No results found';
  const EmptyIcon = props.emptyIcon;
  const renderSortIcon = (direction: 'asc' | 'desc' | 'none') => {
    if (direction === 'asc') {
      return <CaretUpIcon className="size-4 text-text-primary" weight="bold" />;
    }
    if (direction === 'desc') {
      return (
        <CaretDownIcon className="size-4 text-text-primary" weight="bold" />
      );
    }
    return (
      <CaretUpDownIcon className="size-4 text-text-tertiary/70" weight="bold" />
    );
  };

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
              const isPlaceholder = header.isPlaceholder;
              const canSort = header.column.getCanSort();
              const sortState = header.column.getIsSorted();
              const sortDirection =
                sortState === 'asc'
                  ? 'asc'
                  : sortState === 'desc'
                    ? 'desc'
                    : 'none';
              const ariaSort =
                sortDirection === 'asc'
                  ? 'ascending'
                  : sortDirection === 'desc'
                    ? 'descending'
                    : 'none';
              const headerContent = flexRender(
                header.column.columnDef.header,
                header.getContext()
              );

              if (isPlaceholder) {
                return (
                  <TableHead
                    key={header.id}
                    className={cn(
                      'font-medium text-text-table-header uppercase tracking-wider py-3 h-12.5',
                      alignClasses.text
                    )}
                  />
                );
              }

              return (
                <TableHead
                  key={header.id}
                  className={cn(
                    'font-medium text-text-table-header uppercase tracking-wider py-3 h-12.5',
                    alignClasses.text
                  )}
                  aria-sort={canSort ? ariaSort : undefined}
                >
                  {canSort ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      className={cn(
                        'gap-1.5 px-0 hover:bg-transparent',
                        alignClasses.justify
                      )}
                      onClick={header.column.getToggleSortingHandler()}
                    >
                      <TruncateText>{headerContent}</TruncateText>
                      {renderSortIcon(sortDirection)}
                    </Button>
                  ) : (
                    <div
                      className={cn(
                        'flex items-center gap-1.5 text-sm',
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

                    return (
                      <TableCell
                        key={cell.id}
                        className={cn('text-[15px] py-3', alignClasses.text)}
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
                  <EmptyTitle>
                    {emptyTitle}
                  </EmptyTitle>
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
