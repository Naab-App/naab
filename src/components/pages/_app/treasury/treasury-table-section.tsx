import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import { DataTableTabsSection } from '@/components/common/data-table/data-table-tabs-section';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useTreasuryPage } from '@/hooks/pages/_app/treasury/treasury-page';
import { cn } from '@/utils/common/cn';

export function TreasuryTableSection() {
  const treasuryPage = useTreasuryPage();
  const { isMobile } = useBreakpoint();

  if (treasuryPage.isLoading) {
    return (
      <div className="flex flex-col flex-1 min-h-0 w-full px-4 md:pt-4 pb-4 items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  const tableContainerClassName = cn('pt-0 md:px-6', !isMobile && 'pb-4');

  return (
    <DataTableTabsSection
      tabs={treasuryPage.tabs.tabs}
      activeTab={treasuryPage.tabFilter}
      onTabChange={treasuryPage.handleTabFilterChange}
      tabsContainerClassName="md:px-6"
      inlineBleedClassName="-mx-4 md:-mx-6"
    >
      {treasuryPage.tabFilter === 'top-doctors' && (
        <DataTablePage
          {...treasuryPage.dentistDataTableProps}
          containerClassName={tableContainerClassName}
        />
      )}
      {treasuryPage.tabFilter === 'transactions' && (
        <DataTablePage
          {...treasuryPage.transactionDataTableProps}
          containerClassName={tableContainerClassName}
        />
      )}
    </DataTableTabsSection>
  );
}
