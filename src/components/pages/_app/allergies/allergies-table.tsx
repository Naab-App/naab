import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { AddAllergyDialog } from '@/components/dialogts/pages/_app/allergies/add-allergy-dialog';
import { DeleteAllergyDialog } from '@/components/dialogts/pages/_app/allergies/delete-allergy-dialog';
import type { AllergiesHook } from '@/hooks/pages/_app/allergies';

interface AllergiesTableProps {
  allergies: AllergiesHook;
  onTabPrefetch?: (
    value: Parameters<NonNullable<AllergiesHook['handleTabFilterChange']>>[0]
  ) => Promise<void>;
}

export function AllergiesTable(props: AllergiesTableProps) {
  return (
    <>
      <DataTablePage
        tableId="allergies"
        columns={props.allergies.columns}
        data={props.allergies.data}
        isFetching={props.allergies.isFetching}
        tabs={props.allergies.tabs}
        action={props.allergies.action ?? undefined}
        rowActions={props.allergies.rowActions}
        labels={props.allergies.labels}
        filterFields={props.allergies.filterFields}
        tabFilter={props.allergies.tabFilter}
        onTabFilterChange={props.allergies.handleTabFilterChange}
        onTabPrefetch={props.onTabPrefetch}
        onRowClick={props.allergies.handleRowClick}
        onSearchChange={props.allergies.onSearchChange}
      />
      <AddAllergyDialog allergyDialog={props.allergies.allergyDialog} />
      <DeleteAllergyDialog deleteDialog={props.allergies.deleteDialog} />
    </>
  );
}
