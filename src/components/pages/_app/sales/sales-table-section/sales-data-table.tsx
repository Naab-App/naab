import { Fragment } from 'react';

import type { InvoiceListItem } from '@/api/invoices/types';
import {
  CaretDownIcon,
  CaretUpDownIcon,
  CaretUpIcon
} from '@phosphor-icons/react';
import { type Header, flexRender } from '@tanstack/react-table';

import { InvoicePaymentsExpansionRow } from './invoice-payments-expansion-row';
import { Checkbox } from '@/components/ui/checkbox';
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
import { cn } from '@/utils/common';

interface SalesDataTableProps {
  dataTable: DataTableHook<InvoiceListItem>;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: React.ElementType;
  onRowClick?: (row: InvoiceListItem) => void;
  isRowExpanded: (rowId: string) => boolean;
  canExpand: (invoice: InvoiceListItem) => boolean;
}

interface SalesDataTableComponentProps {
  props: SalesDataTableProps;
}

function SortIcon<TData>(props: { header: Header<TData, unknown> }) {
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
    return { text: 'text-center', justify: 'justify-center' };
  }

  if (align === 'right') {
    return { text: 'text-end', justify: 'justify-end' };
  }

  return { text: 'text-start', justify: 'justify-start' };
}

export function SalesDataTable(componentProps: SalesDataTableComponentProps) {
  const props = componentProps.props;
  const table = props.dataTable.table;
  const emptyTitle = props.emptyTitle || 'No results found';
  const EmptyIcon = props.emptyIcon;

  const handleSelectAll = (value: boolean | 'indeterminate') => {
    props.dataTable.handleSelectAll(value === true);
  };

  const handleRowClick = (row: InvoiceListItem, event: React.MouseEvent) => {
    // Skip click for cancelled invoices
    if (row.status === 'cancelled') return;

    const target = event.target as HTMLElement;
    const isButton = target.closest('button') !== null;
    const isCheckbox = target.closest('[role="checkbox"]') !== null;
    if (isButton || isCheckbox) {
      return;
    }
    props.onRowClick?.(row);
  };

  const isRowClickable = (invoice: InvoiceListItem) => {
    return props.onRowClick && invoice.status !== 'cancelled';
  };

  const columnsCount = table.getAllColumns().length + 1;

  return (
    <Table containerClassName="rounded-xl h-[568px] overflow-y-auto scrollbar-hidden hover:scrollbar-visible">
      <TableHeader className="[&_tr]:border-0 sticky top-0 z-10 bg-background-table-header">
        {table.getHeaderGroups().map((headerGroup) => (
          <TableRow
            key={headerGroup.id}
            className="bg-background-table-header border-b border-border-default/60 hover:bg-background-table-header"
          >
            <TableHead className="w-14 py-3 h-12.5">
              <Checkbox
                size="lg"
                aria-label="Select all"
                checked={
                  props.dataTable.isAllSelected
                    ? true
                    : props.dataTable.isIndeterminate
                      ? 'indeterminate'
                      : false
                }
                onCheckedChange={handleSelectAll}
              />
            </TableHead>
            {headerGroup.headers.map((header) => {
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
          table.getRowModel().rows.map((row) => {
            const invoice = row.original;
            const isExpanded = props.isRowExpanded(invoice.id);

            return (
              <Fragment key={row.id}>
                <TableRow
                  className={cn(
                    'border-b border-border-default/40 hover:bg-background-surface/30',
                    isRowClickable(invoice) && 'cursor-pointer',
                    !isRowClickable(invoice) && invoice.status === 'cancelled' && 'opacity-60',
                    isExpanded && 'bg-background-surface/20'
                  )}
                  data-state={row.getIsSelected() && 'selected'}
                  onClick={(event) => handleRowClick(row.original, event)}
                >
                  <TableCell className="w-14">
                    <Checkbox
                      className="mr-3"
                      size="lg"
                      aria-label={`Select row ${row.id}`}
                      checked={row.getIsSelected()}
                      onCheckedChange={(value) => row.toggleSelected(!!value)}
                    />
                  </TableCell>
                  {row.getVisibleCells().map((cell) => {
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
                    props={{
                      payments: invoice.payments,
                      colSpan: columnsCount,
                      invoiceId: invoice.id
                    }}
                  />
                )}
              </Fragment>
            );
          })
        ) : (
          <tr className="hover:bg-transparent">
            <TableCell colSpan={columnsCount} className="py-12 text-center">
              <Empty className="border-0 p-0 h-[420px]">
                <EmptyHeader>
                  {EmptyIcon && (
                    <EmptyMedia variant="icon" className="mx-auto">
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
