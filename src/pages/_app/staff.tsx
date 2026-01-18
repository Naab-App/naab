import { clinics } from '@/api/clinics';

import { PageLayout } from '@/components/common/page-layout';
import { StaffTable } from '@/components/pages/_app/staff';
import { useStaff } from '@/hooks/pages/_app/staff';

export function StaffPage() {
  const staffQuery = clinics.useListClinicStaff();
  const staff = useStaff({
    membersData: staffQuery.data?.members ?? [],
    invitationsData: staffQuery.data?.invitations ?? []
  });
  const staffTableProps = { staff };

  return (
    <PageLayout>
      <StaffTable props={staffTableProps} />
    </PageLayout>
  );
}
