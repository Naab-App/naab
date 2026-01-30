import { clinics } from '@/api/clinics';
import { dentistsListQueryOptions } from '@/api/dentists';
import { permissions } from '@/api/permissions';
import { useQuery } from '@tanstack/react-query';
import { useParams } from '@tanstack/react-router';

import { PageLayout } from '@/components/common/page-layout';
import { StaffDetail } from '@/components/pages/_app/staff-detail';
import { useStaffDetail } from '@/hooks/pages/_app/staff-detail';

export function StaffDetailPage() {
  const { memberId } = useParams({ from: '/_app/staff_/$memberId' });
  const staffQuery = clinics.useListClinicStaff();
  const { data: dentistsData } = useQuery(dentistsListQueryOptions());
  const groupedPermissionsQuery = permissions.useGetGroupedPermissions();
  const memberPermissionsQuery = permissions.useGetMemberPermissions(memberId);

  const staffDetail = useStaffDetail({
    memberId,
    membersData: staffQuery.data?.members ?? [],
    invitationsData: staffQuery.data?.invitations ?? [],
    dentistsData: dentistsData ?? null,
    groupedPermissions: groupedPermissionsQuery.data ?? null,
    memberPermissions: memberPermissionsQuery.data ?? null,
    isLoading:
      staffQuery.isLoading ||
      groupedPermissionsQuery.isLoading ||
      memberPermissionsQuery.isLoading
  });

  return (
    <PageLayout>
      <StaffDetail staffDetail={staffDetail} />
    </PageLayout>
  );
}
