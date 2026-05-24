import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import { DataTableTabsSection } from '@/components/common/data-table/data-table-tabs-section';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import type { TreasuryTableSectionHook } from '@/hooks/pages/_app/treasury/treasury-table-section';

interface TreasuryTableSectionProps {
  treasuryTableSection: TreasuryTableSectionHook;
}

export function TreasuryTableSection(props: TreasuryTableSectionProps) {
  if (props.treasuryTableSection.isLoading) {
    return (
      <div className="flex flex-col flex-1 min-h-0 w-full px-4 md:pt-4 pb-4 items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <DataTableTabsSection
      tabs={props.treasuryTableSection.tabs.tabs}
      activeTab={props.treasuryTableSection.tabFilter}
      onTabChange={props.treasuryTableSection.handleTabFilterChange}
      tabsContainerClassName="md:px-6"
      inlineBleedClassName="-mx-4 md:-mx-6"
    >
      <DataTablePage
        {...props.treasuryTableSection.activeDataTableProps}
        containerClassName={props.treasuryTableSection.tableContainerClassName}
      />
    </DataTableTabsSection>
  );
}
