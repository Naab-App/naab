import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { AddFamilyDialog } from '@/components/dialogts/pages/_app/families/add-family-dialog';
import { DeleteFamilyDialog } from '@/components/dialogts/pages/_app/families/delete-family-dialog';
import { FamilyDetailsDialog } from '@/components/dialogts/pages/_app/families/family-details-dialog';
import type { ServerSortHook } from '@/hooks/common/sorting';
import type { UseAdvancedFiltersReturn } from '@/hooks/common/use-advanced-filters';
import type { FamiliesHook } from '@/hooks/pages/_app/families';

interface FamiliesTableProps {
  families: FamiliesHook;
  advancedFilters: UseAdvancedFiltersReturn;
  onSearchChange: (value: string) => void;
  serverSort: ServerSortHook;
  showInitialSkeleton?: boolean;
}

export function FamiliesTable(props: FamiliesTableProps) {
  return (
    <>
      <DataTablePage
        tableId="families"
        columns={props.families.columns}
        data={props.families.data}
        isLoading={props.families.isLoading}
        isFetching={props.families.isFetching}
        tabs={props.families.tabs}
        action={props.families.action ?? undefined}
        rowActions={props.families.rowActions}
        labels={props.families.labels}
        advancedFilters={props.advancedFilters}
        onSearchChange={props.onSearchChange}
        tabFilter={props.families.tabFilter}
        onTabFilterChange={props.families.handleTabFilterChange}
        onRowClick={props.families.handleRowClick}
        onRowHover={props.families.handleRowHover}
        columnSortMapping={props.serverSort.columnSortMapping}
        onSortingChange={props.serverSort.onSortingChange}
        showInitialSkeleton={props.showInitialSkeleton}
      />
      <AddFamilyDialog familyDialog={props.families.familyDialog} />
      <DeleteFamilyDialog deleteDialog={props.families.deleteDialog} />
      <FamilyDetailsDialog
        isOpen={props.families.detailsDialog.isOpen}
        familyId={props.families.detailsDialog.selectedFamilyId}
        onClose={props.families.detailsDialog.close}
      />
    </>
  );
}
