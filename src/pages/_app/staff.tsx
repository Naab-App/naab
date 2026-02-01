import { clinics } from '@/api/clinics';
import { dentistsListQueryOptions } from '@/api/dentists';
import { PERMISSIONS } from '@/constants/core/route-permissions';
import { usePermissions } from '@/hooks/common';
import { useQuery } from '@tanstack/react-query';

import { PageLayout } from '@/components/common/page-layout';
import { StaffTable } from '@/components/pages/_app/staff';
import { useStaff } from '@/hooks/pages/_app/staff';

export function StaffPage() {
  const { hasPermission } = usePermissions();
  const canReadStaff = hasPermission(PERMISSIONS.STAFF_READ);

  const staffQuery = clinics.useListClinicStaff(undefined, {
    enabled: canReadStaff
  });
  const { data: dentistsData } = useQuery({
    ...dentistsListQueryOptions(),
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
