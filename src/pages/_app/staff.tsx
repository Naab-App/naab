import { clinics } from '@/api/clinics';
import { dentistsListQueryOptions } from '@/api/dentists';
import { useQuery } from '@tanstack/react-query';

import { PageLayout } from '@/components/common/page-layout';
import { StaffTable } from '@/components/pages/_app/staff';
import { useStaff } from '@/hooks/pages/_app/staff';

export function StaffPage() {
  const staffQuery = clinics.useListClinicStaff(undefined);
  const { data: dentistsData } = useQuery(dentistsListQueryOptions());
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
