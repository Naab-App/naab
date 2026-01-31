import { useState } from 'react';

import { clinics } from '@/api/clinics';
import { dentistsListQueryOptions } from '@/api/dentists';
import { permissions } from '@/api/permissions';
import { useQuery } from '@tanstack/react-query';
import { useParams } from '@tanstack/react-router';

import { PageLayout } from '@/components/common/page-layout';
import { StaffDetail } from '@/components/pages/_app/staff-detail';
import { useDebounce } from '@/hooks/common';
import { useStaffDetail } from '@/hooks/pages/_app/staff-detail';

const SEARCH_DEBOUNCE_MS = 300;

export function StaffDetailPage() {
  const { memberId } = useParams({ from: '/_app/staff_/$memberId' });
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, SEARCH_DEBOUNCE_MS);
  const staffQuery = clinics.useListClinicStaff(debouncedSearch || undefined);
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
      memberPermissionsQuery.isLoading,
    searchQuery,
    setSearchQuery
  });

  return (
    <PageLayout>
      <StaffDetail staffDetail={staffDetail} />
    </PageLayout>
  );
}
