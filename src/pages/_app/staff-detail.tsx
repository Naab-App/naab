import { useState } from 'react';
import { api } from '@/api';
import { useQuery } from '@tanstack/react-query';
import { useParams } from '@tanstack/react-router';
import { StaffDetail } from '@/components/pages/_app/staff-detail/staff-detail';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import { useDebounce } from '@/hooks/common/use-debounce';
import { useStaffDetail } from '@/hooks/pages/_app/staff-detail/staff-detail';

export function StaffDetailPage() {
  const { memberId } = useParams({ from: '/_app/staff_/$memberId' });
  const [searchQuery, setSearchQuery] = useState('');
  const debouncedSearch = useDebounce(searchQuery, SEARCH_INPUT_DEBOUNCE_MS);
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

  return <StaffDetail staffDetail={staffDetail} />;
}
