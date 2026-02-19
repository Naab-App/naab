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

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full px-4 md:px-6 pt-3 md:pt-4 pb-4 md:pb-6">
      <Tabs
        tabs={treasuryTables.tabs.tabs}
        activeTab={treasuryTables.tabFilter}
        onTabChange={treasuryTables.handleTabFilterChange}
      />
      {isTopDoctorsTab ? (
        <>
          <div className="mt-2 md:mt-4 max-md:mb-1 shrink-0">
            <DataTableActionBar
              dataTable={dentistsDataTable}
              entriesKey={treasuryTables.labels.topDoctors.entriesKey}
              entriesIcon={treasuryTables.labels.topDoctors.entriesIcon}
              searchPlaceholder={
                treasuryTables.labels.topDoctors.searchPlaceholder
              }
              advancedFilters={treasuryTables.dentistAdvancedFilters}
            />
          </div>
          <div className="mt-3 md:mt-6 flex-1 min-h-0 overflow-hidden">
            <DataTableCore
              dataTable={dentistsDataTable}
              labels={treasuryTables.labels.topDoctors}
            />
          </div>
        </>
      ) : (
        <>
          <div className="mt-2 md:mt-4 max-md:mb-1 shrink-0">
            <DataTableActionBar
              dataTable={transactionsDataTable}
              entriesKey={treasuryTables.labels.transactions.entriesKey}
              entriesIcon={treasuryTables.labels.transactions.entriesIcon}
              searchPlaceholder={
                treasuryTables.labels.transactions.searchPlaceholder
              }
              advancedFilters={treasuryTables.transactionAdvancedFilters}
            />
          </div>
          <div className="mt-3 md:mt-6 flex-1 min-h-0 overflow-hidden">
            <DataTableCore
              dataTable={transactionsDataTable}
              labels={treasuryTables.labels.transactions}
            />
          </div>
        </>
      )}
    </div>
  );
}
