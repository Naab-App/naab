import { Tabs } from '@/components/common/custom-tabs';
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
  const activeTable = isTopDoctorsTab ? (
    <DataTableCore dataTable={dentistsDataTable} labels={currentLabels} />
  ) : (
    <DataTableCore dataTable={transactionsDataTable} labels={currentLabels} />
  );

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full px-4 md:px-6 pt-3 md:pt-4 pb-4 md:pb-6">
      <Tabs
        tabs={treasuryTables.tabs.tabs}
        activeTab={treasuryTables.tabFilter}
        onTabChange={treasuryTables.handleTabFilterChange}
      />
      <div className="mt-4 md:mt-6 flex-1 min-h-0 overflow-hidden">
        {activeTable}
      </div>
    </div>
  );
}
