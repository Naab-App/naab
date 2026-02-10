import { DataTablePage } from '@/components/common/data-table';
import type { AllergiesHook } from '@/hooks/pages/_app/allergies';

import { AddAllergyDialog } from './add-allergy-dialog';
import { DeleteAllergyDialog } from './delete-allergy-dialog';

interface AllergiesTableProps {
  allergies: AllergiesHook;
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
        labels={props.allergies.labels}
        tabFilter={props.allergies.tabFilter}
        onTabFilterChange={props.allergies.handleTabFilterChange}
        onRowClick={props.allergies.handleRowClick}
        onSearchChange={props.allergies.onSearchChange}
        customFilterFn={props.allergies.customFilterFn}
      />
      <AddAllergyDialog allergyDialog={props.allergies.allergyDialog} />
      <DeleteAllergyDialog deleteDialog={props.allergies.deleteDialog} />
    </>
  );
}
