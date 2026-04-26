import { memo } from 'react';
import type { DataTablePageProps } from '@/@types/common/components/data-table/data-table-page';
import { DataTableActionBar } from '@/components/common/data-table/data-table-action-bar/data-table-action-bar';
import { DataTablePageTable } from '@/components/common/data-table/data-table-page/data-table-page-table';
import { DataTablePagination } from '@/components/common/data-table/data-table-page/data-table-pagination';
import { DataTableTabs } from '@/components/common/data-table/data-table-page/data-table-tabs';
import { useDataTablePage } from '@/hooks/common/data-table-page';
import { cn } from '@/utils/common/cn';

function DataTablePageInner<
  TData,
  TValue = unknown,
  TTab extends string = string
>(props: DataTablePageProps<TData, TValue, TTab>) {
  const dataTablePage = useDataTablePage(props);

  return (
    <div
      className={cn(
        'flex flex-col h-full min-h-0 w-full overflow-hidden px-4 pb-0 md:pb-4',
        dataTablePage.containerClassName
      )}
      aria-busy={dataTablePage.isDataFetching}
    >
      <DataTableTabs dataTablePage={dataTablePage} />
      <div className="mt-2 md:mt-4 max-md:mb-1 shrink-0">
        <DataTableActionBar dataTablePage={dataTablePage} />
      </div>
      <DataTablePageTable dataTablePage={dataTablePage} />
      {dataTablePage.shouldRenderPagination && (
        <div
          className={cn(
            'shrink-0 mt-auto transition-opacity duration-300 ease-out',
            dataTablePage.shouldShowLoadingState &&
              'pointer-events-none opacity-60',
            dataTablePage.isTableBusy && 'pointer-events-none'
          )}
        >
          <DataTablePagination dataTablePage={dataTablePage} />
        </div>
      )}
    </div>
  );
}

export const DataTablePage = memo(
  DataTablePageInner
) as typeof DataTablePageInner;
