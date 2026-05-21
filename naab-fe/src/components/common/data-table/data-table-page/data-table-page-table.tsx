import { memo } from 'react';
import { InfiniteScrollSentinel } from './infinite-scroll-sentinel';
import { DataTableCore } from '@/components/common/data-table/data-table-core/data-table-core';
import { TableLoadingOverlay } from '@/components/common/table-loading-overlay';
import type { DataTablePageResult } from '@/hooks/common/data-table-page';
import { cn } from '@/utils/common/cn';

interface DataTablePageTableProps<TData> {
  dataTablePage: DataTablePageResult<TData>;
}

function DataTablePageTableComponent<TData>(
  props: DataTablePageTableProps<TData>
) {
  const {
    coreProps,
    isMobile,
    scrollContainerRef,
    showLoading,
    tableContentMinHeight
  } = props.dataTablePage;
  const minHeightStyle = tableContentMinHeight
    ? {
        minHeight: `min(100%, ${tableContentMinHeight}px)`
      }
    : undefined;

  return (
    <div
      ref={scrollContainerRef}
      className={cn(
        'mt-3 md:mt-6 flex-1 min-h-0 min-w-0 relative',
        isMobile &&
          'overflow-auto scrollbar-hidden touch-pan-x touch-pan-y overscroll-contain [-webkit-overflow-scrolling:touch]'
      )}
    >
      <div
        className={cn(
          'h-full transition-opacity duration-300 ease-out',
          isMobile && 'h-auto',
          showLoading && 'opacity-90'
        )}
        style={minHeightStyle}
      >
        <DataTableCore {...coreProps} />
      </div>
      <TableLoadingOverlay isActive={showLoading} />
      {isMobile && (
        <InfiniteScrollSentinel dataTablePage={props.dataTablePage} />
      )}
    </div>
  );
}

function areDataTablePageTablePropsEqual<TData>(
  previous: DataTablePageTableProps<TData>,
  next: DataTablePageTableProps<TData>
): boolean {
  const previousPage = previous.dataTablePage;
  const nextPage = next.dataTablePage;

  return (
    previousPage.coreProps === nextPage.coreProps &&
    previousPage.embedded === nextPage.embedded &&
    previousPage.isMobile === nextPage.isMobile &&
    previousPage.scrollContainerRef === nextPage.scrollContainerRef &&
    previousPage.showLoading === nextPage.showLoading &&
    previousPage.tableContentMinHeight === nextPage.tableContentMinHeight &&
    previousPage.sentinelRef === nextPage.sentinelRef
  );
}

export const DataTablePageTable = memo(
  DataTablePageTableComponent,
  areDataTablePageTablePropsEqual
) as typeof DataTablePageTableComponent;
