import { api } from '@/api';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { StaffTable } from '@/components/pages/_app/staff/staff-table/staff-table';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useStaff } from '@/hooks/pages/_app/staff';

export function StaffPage() {
  const queryClient = useQueryClient();
  const { hasPermission } = usePermissions();
  const canReadStaff = hasPermission(PERMISSIONS.STAFF_READ);

  const staffQuery = api.clinics.hooks.useListClinicStaff(undefined, {
    enabled: canReadStaff
  });
  const { data: dentistsData } = useQuery({
    ...api.dentists.queryOptions.list(),
    enabled: canReadStaff
  });

  const prefetchTabData = async () => {
    if (!canReadStaff) {
      return;
    }
    await queryClient.ensureQueryData(
      api.clinics.queryOptions.staffList(undefined)
    );
  };

  const staff = useStaff({
    membersData: staffQuery.data?.members ?? [],
    invitationsData: staffQuery.data?.invitations ?? [],
    dentistsData: dentistsData ?? null,
    isFetching: staffQuery.isFetching
  });

  return <StaffTable staff={staff} onTabPrefetch={prefetchTabData} />;
}
