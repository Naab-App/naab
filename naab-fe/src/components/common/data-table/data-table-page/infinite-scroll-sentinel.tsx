import { LoadingSpinner } from '@/components/common/loading-spinner';
import type { DataTablePageResult } from '@/hooks/common/data-table-page';
import { cn } from '@/utils/common/cn';

interface InfiniteScrollSentinelProps<TData> {
  dataTablePage: DataTablePageResult<TData>;
}

export function InfiniteScrollSentinel<TData>(
  props: InfiniteScrollSentinelProps<TData>
) {
  const { hasMoreRows, isLoadingMore, sentinelRef } = props.dataTablePage;

  if (!hasMoreRows && !isLoadingMore) {
    return null;
  }

  return (
    <div
      ref={sentinelRef}
      className={cn('flex justify-center py-3', !isLoadingMore && 'h-1 py-0')}
    >
      {isLoadingMore && (
        <LoadingSpinner size="xxs" color="primary" removePadding />
      )}
    </div>
  );
}
