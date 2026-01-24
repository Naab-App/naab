import { Tabs } from '@/components/common/custom-tabs';
import { DataTableCore } from '@/components/common/data-table';
import { useDataTable } from '@/hooks/common/data-table';
import { useTreasuryTables } from '@/hooks/pages/_app/treasury';

export function TreasuryTableSection() {
  const treasuryTables = useTreasuryTables();
  const isTopDoctorsTab = treasuryTables.tabFilter === 'top-doctors';

  const dentistsDataTable = useDataTable({
    columns: treasuryTables.dentistColumns,
    data: treasuryTables.dentistsData,
    pageSize: 10
  });

  const transactionsDataTable = useDataTable({
    columns: treasuryTables.transactionColumns,
    data: treasuryTables.transactionsData,
    pageSize: 10
  });

  const currentLabels = isTopDoctorsTab
    ? treasuryTables.labels.topDoctors
    : treasuryTables.labels.transactions;

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full px-4 md:px-6 pt-3 md:pt-4 pb-4 md:pb-6">
      <Tabs
        tabs={treasuryTables.tabs.tabs}
        activeTab={treasuryTables.tabFilter}
        onTabChange={treasuryTables.handleTabFilterChange}
      />
      <div className="mt-4 md:mt-6 flex-1 min-h-0 overflow-hidden">
        {isTopDoctorsTab ? (
          <DataTableCore
            dataTable={dentistsDataTable}
            emptyTitle={currentLabels.emptyTitle}
            emptyDescription={currentLabels.emptyDescription}
            emptyIcon={currentLabels.emptyIcon}
          />
        ) : (
          <DataTableCore
            dataTable={transactionsDataTable}
            emptyTitle={currentLabels.emptyTitle}
            emptyDescription={currentLabels.emptyDescription}
            emptyIcon={currentLabels.emptyIcon}
          />
        )}
      </div>
    </div>
  );
}
