import { clinics } from '@/api/clinics';

import { PageLayout } from '@/components/common/page-layout';
import { StaffTable } from '@/components/pages/_app/staff';
import { useStaff } from '@/hooks/pages/_app/staff';

export function StaffPage() {
  const membersQuery = clinics.useListClinicMembers();
  const invitationsQuery = clinics.useListClinicInvitations();
  const staff = useStaff({
    membersData: membersQuery.data?.members ?? [],
    invitationsData: invitationsQuery.data ?? []
  });
  const staffTableProps = { staff };

  return (
    <PageLayout>
      <StaffTable props={staffTableProps} />
    </PageLayout>
  );
}
