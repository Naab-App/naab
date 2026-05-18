import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { CreateAdminUserDialog } from '@/components/dialogts/pages/_admin/users/create-admin-user-dialog';
import { ExtendTrialDialog } from '@/components/dialogts/pages/_admin/users/extend-trial-dialog';
import { ManageClinicPlanDialog } from '@/components/dialogts/pages/_admin/users/manage-clinic-plan-dialog';
import type { AdminUsersPageResultHook } from '@/hooks/pages/_admin/users-page';

export function AdminUsersTable(props: AdminUsersPageResultHook) {
  return (
    <>
      <DataTablePage
        tableId="admin-users"
        columns={props.adminUsers.columns}
        data={props.adminUsers.data}
        isLoading={props.adminUsers.isLoading}
        isFetching={props.adminUsers.isFetching}
        tabs={props.adminUsers.tabs}
        rowActions={props.adminUsers.rowActions}
        labels={props.adminUsers.labels}
        action={props.adminUsers.action}
        isSourceEmpty={props.isSourceEmpty}
        advancedFilters={props.advancedFilters}
        onSearchChange={props.onSearchChange}
        tabFilter={props.adminUsers.tabFilter}
        onTabFilterChange={props.adminUsers.handleTabFilterChange}
        columnSortMapping={props.tableSort.columnSortMapping}
        onSortingChange={props.tableSort.onSortingChange}
        serverPagination={props.serverPagination}
        manualTabFilter
      />
      {props.managePlanDialog.user && (
        <ManageClinicPlanDialog
          isOpen={props.managePlanDialog.isOpen}
          user={props.managePlanDialog.user}
          onClose={props.managePlanDialog.closeDialog}
        />
      )}
      {props.extendTrialDialog.user && (
        <ExtendTrialDialog
          isOpen={props.extendTrialDialog.isOpen}
          user={props.extendTrialDialog.user}
          onClose={props.extendTrialDialog.closeDialog}
        />
      )}
      <CreateAdminUserDialog dialog={props.createAdminUserDialog} />
    </>
  );
}
