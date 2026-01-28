import { Tabs } from '@/components/common/custom-tabs';
import { DataTableCore } from '@/components/common/data-table';
import { useDataTable } from '@/hooks/common/data-table';
import { useClinicTables } from '@/hooks/pages/_app/clinic';

export function ClinicTableSection() {
  const clinicTables = useClinicTables();
  const isTopDoctorsTab = clinicTables.tabFilter === 'top-doctors';

  const dentistsDataTable = useDataTable({
    columns: clinicTables.dentistColumns,
    data: clinicTables.dentistsData,
    pageSize: 10,
    initialSorting: clinicTables.dentistSorting,
    onSortingChange: clinicTables.onDentistSortingChange
  });

  const transactionsDataTable = useDataTable({
    columns: clinicTables.transactionColumns,
    data: clinicTables.transactionsData,
    pageSize: 10,
    initialSorting: clinicTables.transactionSorting,
    onSortingChange: clinicTables.onTransactionSortingChange
  });

  const currentLabels = isTopDoctorsTab
    ? clinicTables.labels.topDoctors
    : clinicTables.labels.transactions;

  return (
    <div className="flex flex-col flex-1 min-h-0 w-full px-4 md:px-6 pt-3 md:pt-4 pb-4 md:pb-6">
      <Tabs
        tabs={clinicTables.tabs.tabs}
        activeTab={clinicTables.tabFilter}
        onTabChange={clinicTables.handleTabFilterChange}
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
