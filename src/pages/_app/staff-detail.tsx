import { useState } from 'react';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { hooks as dentistsHooks } from '@/lib/convex/data/dentists';
import { hooks as staffHooks } from '@/lib/convex/data/staff';
import { useParams } from '@tanstack/react-router';
import { StaffDetail } from '@/components/pages/_app/staff-detail/staff-detail';
import { PERMISSIONS } from '@/constants/core/permissions';
import { useStaffDetail } from '@/hooks/pages/_app/staff-detail/staff-detail';

export function StaffDetailPage() {
  const { memberId: memberIdParam } = useParams({
    from: '/_app/staff_/$memberId'
  });
  const memberId = memberIdParam;
  const [searchQuery, setSearchQuery] = useState('');
  const activeClinicQuery = clinicHooks.useGetActiveClinicSelection();
  const activeClinic = activeClinicQuery.data;
  const clinicId = activeClinic?.id ?? null;
  const memberRowsQuery = staffHooks.useGetStaffMembers(undefined, {
    enabled: !!clinicId
  });
  const dentistsQuery = dentistsHooks.useGetDentists(
    { page: 1, limit: 100 },
    { enabled: !!clinicId }
  );
  const groupedPermissionsQuery = staffHooks.useGetStaffPermissionGroups({
    enabled: !!clinicId
  });
  const staffContextQuery = staffHooks.useGetStaffContext({
    enabled: !!clinicId
  });
  const memberPermissionsQuery = staffHooks.useGetStaffMemberPermissions(
    memberId,
    { enabled: !!clinicId }
  );
  const memberRows = memberRowsQuery.data;
  const groupedPermissions = groupedPermissionsQuery.data;
  const staffContext = staffContextQuery.data;
  const memberPermissions = memberPermissionsQuery.data;
  const canEditPermissions =
    staffContext?.isOwner === true ||
    staffContext?.permissions.includes(PERMISSIONS.ROLES_UPDATE) === true;

  const staffDetail = useStaffDetail({
    clinicId,
    memberId,
    membersData:
      (memberRows ?? [])
        .filter((member) => member.status === 'active')
        .map((member) => ({
          id: member.memberId,
          userId: member.userId,
          role: member.role ?? 'member',
          createdAt: new Date(
            member.acceptedAt ?? member.joinedAt
          ).toISOString(),
          user: {
            id: member.userId,
            name: member.user?.name ?? 'Member',
            email: member.user?.email ?? '',
            image: member.user?.image ?? null
          }
        })) ?? [],
    dentistsData: dentistsQuery.data
      ? {
          data: dentistsQuery.data.data
        }
      : null,
    groupedPermissions: groupedPermissions ?? null,
    memberPermissions: memberPermissions ?? null,
    canEditPermissions,
    isLoading:
      activeClinicQuery.isPending ||
      (!!clinicId && memberRowsQuery.isPending) ||
      (!!clinicId && groupedPermissionsQuery.isPending) ||
      (!!clinicId && staffContextQuery.isPending) ||
      (!!clinicId && memberPermissionsQuery.isPending),
    searchQuery,
    setSearchQuery
  });

  return <StaffDetail staffDetail={staffDetail} />;
}
