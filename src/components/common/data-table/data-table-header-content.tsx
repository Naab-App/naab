import { flexRender } from '@tanstack/react-table';
import type { Header } from '@tanstack/react-table';
import { TruncateText } from '@/components/common/truncate-text';
import { cn } from '@/utils/common/cn';

interface DataTableHeaderAlignClasses {
  text: string;
  justify: string;
}

interface DataTableHeaderContentProps<TData> {
  header: Header<TData, unknown>;
  alignClasses: DataTableHeaderAlignClasses;
  isSortTransitionLocked: boolean;
  startSortTransitionLock: (columnId: string) => void;
  clearSortTransitionLock: (columnId: string) => void;
}

export function DataTableHeaderContent<TData>(
  props: DataTableHeaderContentProps<TData>
) {
  const {
    alignClasses,
    clearSortTransitionLock,
    header,
    isSortTransitionLocked
  } = props;
  const canSort = header.column.getCanSort();
  const columnId = header.column.id;
  const headerContent = flexRender(
    header.column.columnDef.header,
    header.getContext()
  );
  const toggleSorting = header.column.getToggleSortingHandler();

  if (canSort) {
    return (
      <button
        type="button"
        className={cn(
          'flex items-center gap-1.5 px-2 min-w-0 w-full h-full text-sm cursor-pointer outline-none',
          alignClasses.justify
        )}
        onClick={(event) => {
          if (isSortTransitionLocked) {
            event.preventDefault();

            return;
          }
          props.startSortTransitionLock(columnId);
          toggleSorting?.(event);
          clearSortTransitionLock(columnId);
        }}
      >
        <TruncateText>{headerContent}</TruncateText>
        {/* TEMPORARY: Sort arrows hidden - restore {sortIcon} to show */}
      </button>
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
}
