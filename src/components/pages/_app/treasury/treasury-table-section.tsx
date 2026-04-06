import { Tabs } from '@/components/common/custom-tabs';
import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useTreasuryTables } from '@/hooks/pages/_app/treasury/treasury-tables';
import { cn } from '@/utils/common/cn';

export function TreasuryTableSection() {
  const treasuryTables = useTreasuryTables();
  const { isMobile } = useBreakpoint();

  if (treasuryTables.isLoading) {
    return (
      <div className="flex flex-col flex-1 min-h-0 w-full px-4 md:pt-4 pb-4 items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const tableContainerClassName = cn('pt-0 md:px-6', !isMobile && 'pb-4');

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full">
      <div className="px-4 md:px-6 md:pt-4 shrink-0">
        <Tabs
          tabs={treasuryTables.tabs.tabs}
          activeTab={treasuryTables.tabFilter}
          onTabChange={treasuryTables.handleTabFilterChange}
          inlineBleedClassName="-mx-4 md:-mx-6"
        />
      </div>
      {treasuryTables.tabFilter === 'top-doctors' && (
        <DataTablePage
          tableId="treasury-top-doctors"
          columns={treasuryTables.dentistColumns}
          data={treasuryTables.dentistsData}
          isLoading={treasuryTables.isLoading}
          isFetching={treasuryTables.isFetching}
          labels={treasuryTables.labels.topDoctors}
          advancedFilters={treasuryTables.dentistAdvancedFilters}
          onSearchChange={treasuryTables.onDentistSearchChange}
          columnSortMapping={treasuryTables.dentistSort.columnSortMapping}
          onSortingChange={treasuryTables.dentistSort.onSortingChange}
          containerClassName={tableContainerClassName}
        />
      )}
      {treasuryTables.tabFilter === 'transactions' && (
        <DataTablePage
          tableId="treasury-transactions"
          columns={treasuryTables.transactionColumns}
          data={treasuryTables.transactionsData}
          isLoading={treasuryTables.isLoading}
          isFetching={treasuryTables.isFetching}
          labels={treasuryTables.labels.transactions}
          advancedFilters={treasuryTables.transactionAdvancedFilters}
          onSearchChange={treasuryTables.onTransactionSearchChange}
          columnSortMapping={treasuryTables.transactionSort.columnSortMapping}
          onSortingChange={treasuryTables.transactionSort.onSortingChange}
          containerClassName={tableContainerClassName}
        />
      )}
    </div>
  );
}
