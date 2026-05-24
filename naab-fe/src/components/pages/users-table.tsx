import { DataTablePage } from '@/components/common/data-table/data-table-page';
import { CreateAdminUserDialog } from '@/components/dialogts/pages/_admin/users/create-admin-user-dialog';
import { ManageClinicPlanDialog } from '@/components/dialogts/pages/_admin/users/manage-clinic-plan-dialog';
import type { AdminUsersPageResultHook } from '@/hooks/pages/_admin/users-page';

export function AdminUsersTable(props: AdminUsersPageResultHook) {
  return (
    <>
      <DataTablePage {...props.dataTablePageProps} />
      {props.managePlanDialog.user && (
        <ManageClinicPlanDialog
          isOpen={props.managePlanDialog.isOpen}
          user={props.managePlanDialog.user}
          onClose={props.managePlanDialog.closeDialog}
        />
      )}
      <CreateAdminUserDialog dialog={props.createAdminUserDialog} />
    </>
  );
}
