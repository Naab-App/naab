import { useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { useParams } from '@tanstack/react-router';

import { api } from '@/api';
import { PageLayout } from '@/components/common/page-layout';
import { StaffDetail } from '@/components/pages/_app/staff-detail';
import { useDebounce } from '@/hooks/common';
import { useStaffDetail } from '@/hooks/pages/_app/staff-detail';

const SEARCH_DEBOUNCE_MS = 300;

export function StaffDetailPage() {
  const { memberId } = useParams({ from: '/_app/staff_/$memberId' });
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, SEARCH_DEBOUNCE_MS);
  const staffQuery = api.clinics.hooks.useListClinicStaff(
    debouncedSearch ? { search: debouncedSearch } : undefined
  );
  const { data: dentistsData } = useQuery(api.dentists.queryOptions.list());
  const groupedPermissionsQuery =
    api.permissions.hooks.useGetGroupedPermissions();
  const memberPermissionsQuery =
    api.permissions.hooks.useGetMemberPermissions(memberId);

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
