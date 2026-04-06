import { CaretDownIcon, CaretUpIcon } from '@phosphor-icons/react';
import { flexRender } from '@tanstack/react-table';
import type { Header } from '@tanstack/react-table';
import { TruncateText } from '@/components/common/truncate-text';
import { useMouseImmediatePress } from '@/hooks/common/use-mouse-immediate-press';
import { cn } from '@/utils/common/cn';

interface DataTableHeaderAlignClasses {
  text: string;
  justify: string;
}

interface DataTableHeaderContentProps<TData> {
  header: Header<TData, unknown>;
  alignClasses: DataTableHeaderAlignClasses;
}

export function DataTableHeaderContent<TData>(
  props: DataTableHeaderContentProps<TData>
) {
  const { alignClasses, header } = props;
  const canSort = header.column.getCanSort();
  const sortState = header.column.getIsSorted();
  const headerContent = flexRender(
    header.column.columnDef.header,
    header.getContext()
  );
  const toggleSorting = header.column.getToggleSortingHandler();
  const mouseImmediatePress = useMouseImmediatePress();
  const sortPress = mouseImmediatePress.bindPress((event) => {
    toggleSorting?.(event);
  });

  if (canSort) {
    return (
      <button
        type="button"
        className={cn(
          'flex items-center gap-1.5 px-2 min-w-0 w-full h-full text-sm text-inherit cursor-pointer outline-none',
          alignClasses.justify
        )}
        onPointerDown={sortPress.onPointerDown}
        onPointerUp={sortPress.onPointerUp}
        onPointerCancel={sortPress.onPointerCancel}
        onClick={sortPress.onClick}
      >
        <TruncateText className="text-inherit">{headerContent}</TruncateText>
        <span
          aria-hidden
          className="inline-flex shrink-0 flex-col items-center justify-center leading-none"
        >
          <CaretUpIcon
            className={cn(
              'size-3',
              sortState === 'asc'
                ? 'text-text-primary'
                : 'text-text-tertiary/50'
            )}
            weight="bold"
          />
          <CaretDownIcon
            className={cn(
              'size-3 -mt-1',
              sortState === 'desc'
                ? 'text-text-primary'
                : 'text-text-tertiary/50'
            )}
            weight="bold"
          />
        </span>
      </button>
    );
  }

  return (
    <div
      className={cn(
        'flex items-center gap-1.5 text-sm text-inherit min-w-0 overflow-hidden text-ellipsis',
        alignClasses.justify
      )}
    >
      {headerContent}
    </div>
  );
}
