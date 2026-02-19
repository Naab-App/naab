import { flexRender } from '@tanstack/react-table';
import type { Header } from '@tanstack/react-table';
import { AnimatedSortIcon } from '@/components/common/data-table/animated-sort-icon';
import { TruncateText } from '@/components/common/truncate-text';
import { Button } from '@/components/ui/button';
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
  const sortState = header.column.getIsSorted();
  const columnId = header.column.id;
  const headerContent = flexRender(
    header.column.columnDef.header,
    header.getContext()
  );
  const sortIcon = (
    <AnimatedSortIcon
      direction={sortState}
      onTransitionComplete={() => {
        clearSortTransitionLock(columnId);
      }}
    />
  );
  const toggleSorting = header.column.getToggleSortingHandler();

  if (canSort) {
    return (
      <Button
        variant="ghost"
        size="sm"
        suffixIcon={sortIcon}
        className={cn(
          'gap-1.5 px-2 min-w-0 w-full h-full rounded-none hover:bg-transparent active:bg-transparent focus-visible:bg-transparent focus-visible:ring-0',
          alignClasses.justify
        )}
        onClick={(event) => {
          if (isSortTransitionLocked) {
            event.preventDefault();

            return;
          }
          props.startSortTransitionLock(columnId);
          toggleSorting?.(event);
        }}
      >
        <TruncateText>{headerContent}</TruncateText>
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
}
