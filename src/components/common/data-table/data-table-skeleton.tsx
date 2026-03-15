import type { RowData, Table as TanstackTable } from '@tanstack/react-table';
import { DataTableHeaderContent } from '@/components/common/data-table/data-table-header-content';
import { DataTableSkeletonCell } from '@/components/common/data-table/data-table-skeleton-cell';
import {
  getAlignClasses,
  getColumnAlign,
  getDataTableColumnSizing
} from '@/components/common/data-table/data-table-core.logic';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { cn } from '@/utils/common/cn';

interface DataTableSkeletonProps<TData extends RowData> {
  table: TanstackTable<TData>;
  containerClassName?: string;
  headerClassName?: string;
  headerRowClassName?: string;
  headerCellClassName?: string;
  rowCount?: number;
  rowHeight?: number;
  actionsColumnWidth?: number;
}

const HEADER_BASE_CLASSES =
  'font-medium text-text-table-header uppercase tracking-wider py-3 h-12.5 max-w-none min-w-0 overflow-hidden text-ellipsis';
const CELL_BASE_CLASSES =
  'text-[15px] py-3 max-w-none min-w-0 overflow-hidden text-ellipsis';

export function DataTableSkeleton<TData extends RowData>(
  props: DataTableSkeletonProps<TData>
) {
  const table = props.table;
  const rowCount = Math.max(props.rowCount ?? 6, 1);
  const rowHeight = Math.max(props.rowHeight ?? 45, 1);
  const columns = table.getAllLeafColumns();
  const columnSizing = getDataTableColumnSizing(
    columns,
    props.actionsColumnWidth
  );
  const fallbackColumnWidth =
    columns.length > 0 ? `${(100 / columns.length).toFixed(3)}%` : undefined;

  return (
    <Table
      className="table-fixed"
      containerClassName={cn(
        'rounded-xl h-full overflow-y-auto overflow-x-auto pointer-events-none',
        props.containerClassName
      )}
    >
      <colgroup>
        {columns.map((column) => (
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
        {table.getHeaderGroups().map((headerGroup) => (
          <TableRow
            key={headerGroup.id}
            className={cn(
              'bg-background-table-header border-b border-border-default/60 hover:bg-background-table-header',
              props.headerRowClassName
            )}
          >
            {headerGroup.headers.map((header) => {
              const alignClasses = getAlignClasses(
                getColumnAlign(header.column.columnDef.meta)
              );
              const width =
                columnSizing.widths[header.column.id] ?? fallbackColumnWidth;
              const minWidth = columnSizing.minWidths[header.column.id];

              if (header.isPlaceholder) {
                return (
                  <TableHead
                    key={header.id}
                    className={cn(HEADER_BASE_CLASSES, props.headerCellClassName)}
                    style={{ width, minWidth }}
                  />
                );
              }

              return (
                <TableHead
                  key={header.id}
                  className={cn(
                    HEADER_BASE_CLASSES,
                    alignClasses.text,
                    props.headerCellClassName,
                    header.column.getCanSort() && 'p-0'
                  )}
                  style={{ width, minWidth }}
                  aria-sort="none"
                >
                  <DataTableHeaderContent
                    header={header}
                    alignClasses={alignClasses}
                  />
                </TableHead>
              );
            })}
          </TableRow>
        ))}
      </TableHeader>
      <TableBody>
        {Array.from({ length: rowCount }).map((_, index) => (
          <TableRow
            key={`data-table-skeleton-row-${index}`}
            className="border-b border-border-default/40 hover:bg-transparent"
            style={{ height: `${rowHeight + 7}px` }}
          >
            {columns.map((column) => {
              const align = getColumnAlign(column.columnDef.meta);
              const alignClasses = getAlignClasses(align);
              const width =
                columnSizing.widths[column.id] ?? fallbackColumnWidth;
              const minWidth = columnSizing.minWidths[column.id];
              const skeleton = column.columnDef.meta?.skeleton;
              const inferredSkeleton =
                skeleton ??
                ((column.id === 'actions' ||
                  (typeof column.columnDef.header === 'string' &&
                    column.columnDef.header.trim() === ''))
                  ? { variant: 'icon-actions' as const }
                  : { variant: 'text' as const });

              return (
                <TableCell
                  key={`${column.id}-${index}`}
                  className={cn(CELL_BASE_CLASSES, alignClasses.text)}
                  style={{ width, minWidth }}
                >
                  <DataTableSkeletonCell
                    skeleton={inferredSkeleton}
                    align={align}
                  />
                </TableCell>
              );
            })}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
