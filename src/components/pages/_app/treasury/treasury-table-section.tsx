import { Tabs } from '@/components/common/custom-tabs';
import { DataTableActionBar } from '@/components/common/data-table/data-table-action-bar';
import { DataTableCore } from '@/components/common/data-table/data-table-core';
import { useDataTable } from '@/hooks/common/data-table';
import { useTreasuryTables } from '@/hooks/pages/_app/treasury/treasury-tables';

export function TreasuryTableSection() {
  const treasuryTables = useTreasuryTables();
  const isTopDoctorsTab = treasuryTables.tabFilter === 'top-doctors';

  const dentistsDataTable = useDataTable({
    columns: treasuryTables.dentistColumns,
    data: treasuryTables.dentistsData
  });

  const transactionsDataTable = useDataTable({
    columns: treasuryTables.transactionColumns,
    data: treasuryTables.transactionsData
  });

  const currentLabels = isTopDoctorsTab
    ? treasuryTables.labels.topDoctors
    : treasuryTables.labels.transactions;
  const currentDataTable = isTopDoctorsTab
    ? dentistsDataTable
    : transactionsDataTable;
  const currentAdvancedFilters = isTopDoctorsTab
    ? treasuryTables.dentistAdvancedFilters
    : treasuryTables.transactionAdvancedFilters;

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full px-4 md:px-6 pt-3 md:pt-4 pb-4 md:pb-6">
      <Tabs
        tabs={treasuryTables.tabs.tabs}
        activeTab={treasuryTables.tabFilter}
        onTabChange={treasuryTables.handleTabFilterChange}
      />
      <div className="mt-2 md:mt-4 max-md:mb-1 shrink-0">
        <DataTableActionBar
          dataTable={currentDataTable}
          entriesKey={currentLabels.entriesKey}
          entriesIcon={currentLabels.entriesIcon}
          advancedFilters={currentAdvancedFilters}
        />
      </div>
      <div className="mt-3 md:mt-6 flex-1 min-h-0 overflow-hidden">
        <DataTableCore dataTable={currentDataTable} labels={currentLabels} />
      </div>
    </div>
  );
}
