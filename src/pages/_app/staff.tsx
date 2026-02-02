import { api } from '@/api';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';
import { useQuery } from '@tanstack/react-query';

import { PageLayout } from '@/components/common/page-layout';
import { StaffTable } from '@/components/pages/_app/staff';
import { useStaff } from '@/hooks/pages/_app/staff';

export function StaffPage() {
  const { hasPermission } = usePermissions();
  const canReadStaff = hasPermission(PERMISSIONS.STAFF_READ);

  const staffQuery = api.clinics.hooks.useListClinicStaff(undefined, {
    enabled: canReadStaff
  });
  const { data: dentistsData } = useQuery({
    ...api.dentists.queryOptions.list(),
    enabled: canReadStaff
  });

  const staff = useStaff({
    membersData: staffQuery.data?.members ?? [],
    invitationsData: staffQuery.data?.invitations ?? [],
    dentistsData: dentistsData ?? null
  });

  return (
    <PageLayout>
      <StaffTable staff={staff} />
    </PageLayout>
  );
}
