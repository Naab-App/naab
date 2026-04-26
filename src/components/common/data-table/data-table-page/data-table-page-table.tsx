import { DataTablePageInitialLoading } from './data-table-page-initial-loading';
import { InfiniteScrollSentinel } from './infinite-scroll-sentinel';
import { DataTableCore } from '@/components/common/data-table/data-table-core/data-table-core';
import { TableLoadingOverlay } from '@/components/common/table-loading-overlay';
import type { DataTablePageResult } from '@/hooks/common/data-table-page';
import { cn } from '@/utils/common/cn';

interface DataTablePageTableProps<TData> {
  dataTablePage: DataTablePageResult<TData>;
}

export function DataTablePageTable<TData>({
  dataTablePage
}: DataTablePageTableProps<TData>) {
  return (
    <div
      ref={dataTablePage.scrollContainerRef}
      className={cn(
        'mt-3 md:mt-6 flex-1 min-h-0 relative',
        dataTablePage.isMobile && 'overflow-auto scrollbar-hidden'
      )}
    >
      <DataTablePageInitialLoading dataTablePage={dataTablePage} />
      <div
        className={cn(
          'h-full transition-opacity duration-300 ease-out',
          dataTablePage.isMobile && 'h-auto',
          dataTablePage.shouldShowLoadingState &&
            'pointer-events-none opacity-0',
          !dataTablePage.shouldShowLoadingState && 'opacity-100',
          dataTablePage.isTableBusy && 'opacity-90'
        )}
        style={
          dataTablePage.tableContentMinHeight
            ? {
                minHeight: `min(100%, ${dataTablePage.tableContentMinHeight}px)`
              }
            : undefined
        }
      >
        <DataTableCore {...dataTablePage.coreProps} />
      </div>
      <TableLoadingOverlay isActive={dataTablePage.isTableBusy} />
      {dataTablePage.isMobile && (
        <InfiniteScrollSentinel dataTablePage={dataTablePage} />
      )}
    </div>
  );
}
