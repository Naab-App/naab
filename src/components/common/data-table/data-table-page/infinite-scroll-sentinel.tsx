import { useTranslation } from 'react-i18next';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import type { DataTablePageResult } from '@/hooks/common/data-table-page';
import { cn } from '@/utils/common/cn';

interface InfiniteScrollSentinelProps<TData> {
  dataTablePage: DataTablePageResult<TData>;
}

export function InfiniteScrollSentinel<TData>({
  dataTablePage
}: InfiniteScrollSentinelProps<TData>) {
  const { t } = useTranslation();
  const {
    hasMoreRows: hasMore,
    isLoadingMore: isLoading,
    sentinelRef
  } = dataTablePage;

  if (!hasMore && !isLoading) {
    return null;
  }

  return (
    <div
      ref={sentinelRef}
      className={cn('flex justify-center py-3', !isLoading && 'h-1 py-0')}
    >
      {isLoading && (
        <div className="flex items-center justify-center size-10 rounded-full border border-border-default bg-background-card shadow-xs">
          <LoadingSpinner size="xxs" color="primary" removePadding />
          <span className="sr-only">{t('common.dataTable.loadingMore')}</span>
        </div>
      )}
    </div>
  );
}
