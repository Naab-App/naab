import type { RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { cn } from '@/utils/common/cn';

interface InfiniteScrollSentinelProps {
  sentinelRef: RefObject<HTMLDivElement | null>;
  isLoading: boolean;
  hasMore: boolean;
}

export function InfiniteScrollSentinel(
  props: InfiniteScrollSentinelProps
) {
  const { t } = useTranslation();

  if (!props.hasMore && !props.isLoading) {
    return null;
  }

  return (
    <div
      ref={props.sentinelRef}
      className={cn(
        'flex justify-center py-3',
        !props.isLoading && 'h-1 py-0'
      )}
    >
      {props.isLoading && (
        <div
          className="flex items-center justify-center size-10 rounded-full border border-border-default bg-background-card shadow-xs"
          role="status"
          aria-live="polite"
        >
          <LoadingSpinner size="xxs" color="primary" removePadding />
          <span className="sr-only">
            {t('common.dataTable.loadingMore')}
          </span>
        </div>
      )}
    </div>
  );
}
