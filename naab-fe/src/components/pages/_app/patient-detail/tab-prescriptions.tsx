import { DataTablePage } from '@/components/common/data-table/data-table-page/data-table-page';
import type { PrescriptionsTableHook } from '@/hooks/pages/_app/patient-detail/prescriptions-table';

interface TabPrescriptionsProps {
  prescriptionsTable: PrescriptionsTableHook;
}

export function TabPrescriptions(props: TabPrescriptionsProps) {
  const { prescriptionsTable } = props;

  return (
    <>
      <DataTablePage
        tableId="patient-prescriptions"
        columns={prescriptionsTable.columns}
        data={prescriptionsTable.data}
        isLoading={prescriptionsTable.isLoading}
        isFetching={prescriptionsTable.isFetching}
        action={prescriptionsTable.action}
        rowActions={prescriptionsTable.rowActions}
        labels={prescriptionsTable.labels}
        isSourceEmpty={prescriptionsTable.isSourceEmpty}
        isError={prescriptionsTable.isError}
        onRetry={prescriptionsTable.onRetry}
        advancedFilters={prescriptionsTable.advancedFilters}
        onSearchChange={prescriptionsTable.onSearchChange}
        containerClassName="px-0"
        initialSorting={[{ id: 'createdAt', desc: true }]}
        serverSideSearch
      />
    </>
  );
}
