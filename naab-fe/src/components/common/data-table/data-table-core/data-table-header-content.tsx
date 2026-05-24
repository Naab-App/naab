import type { DataTableHeaderAlignClasses } from '@/@types/common/components/data-table/data-table-header-content';
import { CaretDownIcon, CaretUpIcon } from '@phosphor-icons/react';
import { flexRender, type Header } from '@tanstack/react-table';
import { TruncateText } from '@/components/common/truncate-text';
import { cn } from '@/utils/common/cn';

interface DataTableHeaderContentProps<TData> {
  header: Header<TData, unknown>;
  alignClasses: DataTableHeaderAlignClasses;
}

const HEADER_LAYOUT_CLASSES =
  'flex items-center gap-1.5 min-w-0 text-sm text-inherit';

function sortCaretClass(active: boolean) {
  return cn('size-3', active ? 'text-text-primary' : 'text-text-tertiary/50');
}

export function DataTableHeaderContent<TData>(
  props: DataTableHeaderContentProps<TData>
) {
  const column = props.header.column;
  const canSort = column.getCanSort();
  const sortState = column.getIsSorted();
  const label = (
    <TruncateText className="text-inherit">
      {flexRender(column.columnDef.header, props.header.getContext())}
    </TruncateText>
  );
  const layoutClass = cn(HEADER_LAYOUT_CLASSES, props.alignClasses.justify);

  if (!canSort) {
    return <div className={layoutClass}>{label}</div>;
  }

  return (
    <button
      type="button"
      className={cn(
        layoutClass,
        'h-full w-full cursor-pointer px-2 outline-none touch-pan-x touch-pan-y'
      )}
      onClick={column.getToggleSortingHandler()}
    >
      {label}
      <span className="inline-flex shrink-0 flex-col items-center justify-center leading-none">
        <CaretUpIcon
          className={sortCaretClass(sortState === 'asc')}
          weight="bold"
        />
        <CaretDownIcon
          className={cn(sortCaretClass(sortState === 'desc'), '-mt-1')}
          weight="bold"
        />
      </span>
    </button>
  );
}
