import {
  CaretDownIcon,
  CaretUpDownIcon,
  CaretUpIcon
} from '@phosphor-icons/react';
import { type Header, flexRender } from '@tanstack/react-table';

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

interface DataTableCoreProps<TData> {
  dataTable: DataTableHook<TData>;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyIcon?: React.ElementType;
  onRowClick?: (row: TData) => void;
  onRowHover?: (row: TData) => void;
}

interface DataTableCoreComponentProps<TData> {
  props: DataTableCoreProps<TData>;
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

export function DataTableCore<TData>(
  props: DataTableCoreComponentProps<TData>
) {
  const coreProps = props.props;
  const table = coreProps.dataTable.table;
  const emptyTitle = coreProps.emptyTitle || 'No results found';
  const EmptyIcon = coreProps.emptyIcon;

  const handleSelectAll = (value: boolean | 'indeterminate') => {
    coreProps.dataTable.handleSelectAll(value === true);
  };

  const handleRowClick = (row: TData, event: React.MouseEvent) => {
    const target = event.target as HTMLElement;
    const isCheckbox = target.closest('[role="checkbox"]') !== null;
    if (isCheckbox) {
      return;
    }
    coreProps.onRowClick?.(row);
  };

  return (
    <Table containerClassName="rounded-xl h-[568px] overflow-y-auto scrollbar-hidden hover:scrollbar-visible">
      <TableHeader className="[&_tr]:border-0 sticky top-0 z-10 bg-background-table-header">
        {table.getHeaderGroups().map((headerGroup) => (
          <TableRow
            key={headerGroup.id}
            className="bg-background-table-header border-b border-border-default/60 hover:bg-background-table-header"
          >
            <TableHead className="w-14 ps-4 py-3">
              <Checkbox
                size="lg"
                aria-label="Select all rows"
                checked={
                  coreProps.dataTable.isAllSelected
                    ? true
                    : coreProps.dataTable.isIndeterminate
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
          table.getRowModel().rows.map((row) => (
            <TableRow
              key={row.id}
              className={cn(
                'border-b border-border-default/40 hover:bg-background-surface/30',
                coreProps.onRowClick && 'cursor-pointer'
              )}
              data-state={row.getIsSelected() && 'selected'}
              onClick={(event) => handleRowClick(row.original, event)}
              onMouseEnter={() => coreProps.onRowHover?.(row.original)}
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
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </TableCell>
                );
              })}
            </TableRow>
          ))
        ) : (
          <tr className="hover:bg-transparent">
            <TableCell
              colSpan={table.getAllColumns().length + 1}
              className="py-12 text-center"
            >
              <Empty className="border-0 p-0 h-[420px]">
                <EmptyHeader>
                  {EmptyIcon && (
                    <EmptyMedia variant="icon" className="mx-auto">
                      <EmptyIcon className="size-5" />
                    </EmptyMedia>
                  )}
                  <EmptyTitle>{emptyTitle}</EmptyTitle>
                  {coreProps.emptyDescription && (
                    <EmptyDescription>
                      {coreProps.emptyDescription}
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
