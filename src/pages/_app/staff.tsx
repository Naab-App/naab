import { PageLayout } from '@/components/common/page-layout';
import { StaffTable } from '@/components/pages/_app/staff';
import { clinics } from '@/api/clinics';
import { useStaff } from '@/hooks/pages/_app/staff';

export function StaffPage() {
  const membersQuery = clinics.useListClinicMembers();
  const staff = useStaff({ membersData: membersQuery.data?.members ?? [] });
  const staffTableProps = { staff };

  return (
    <PageLayout>
      <StaffTable props={staffTableProps} />
    </PageLayout>
  );
}
