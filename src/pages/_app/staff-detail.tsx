import { useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useParams } from '@tanstack/react-router';
import { useQuery } from 'convex/react';
import { StaffDetail } from '@/components/pages/_app/staff-detail/staff-detail';
import { useStaffDetail } from '@/hooks/pages/_app/staff-detail/staff-detail';
import type { ConvexDentistDto } from '@/lib/convex/api';

export function StaffDetailPage() {
  const { memberId } = useParams({ from: '/_app/staff_/$memberId' });
  const [searchQuery, setSearchQuery] = useState('');
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();
  const activeClinic = useQuery(
    convexApi.clinics.getActive,
    convexAuthedQuerySkip ? 'skip' : {}
  );
  const clinicId = activeClinic?.id ?? null;
  const memberRows = useQuery(
    convexApi.clinicMembers.list,
    convexAuthedQuerySkip || !clinicId ? 'skip' : { clinicId }
  );
  const dentistsData = useQuery(
    convexApi.dentists.list,
    convexAuthedQuerySkip || !clinicId
      ? 'skip'
      : { clinicId, page: 1, limit: 100 }
  );
  const groupedPermissions = useQuery(
    convexApi.memberPermissions.getGrouped,
    convexAuthedQuerySkip || !clinicId ? 'skip' : { clinicId }
  );
  const memberPermissions = useQuery(
    convexApi.memberPermissions.getMember,
    convexAuthedQuerySkip || !clinicId
      ? 'skip'
      : { clinicId, memberId }
  );

  const staffDetail = useStaffDetail({
    clinicId,
    memberId,
    membersData:
      (memberRows ?? [])
        .filter((member) => member.status === 'active')
        .map((member) => ({
          id: member.memberId,
          userId: member.userId,
          role: member.role ?? 'dentist',
          createdAt: new Date(member.acceptedAt ?? member.joinedAt).toISOString(),
          user: {
            id: member.userId,
            name: member.user?.name ?? 'Member',
            email: member.user?.email ?? '',
            image: member.user?.image ?? null
          }
        })) ?? [],
    dentistsData: dentistsData
      ? {
          data: dentistsData.data.map(
            (row): ConvexDentistDto => ({
              ...row,
              licenseNumber: row.licenseNumber ?? null,
              specialization: row.specialization ?? null,
              phone: row.phone ?? null,
              bio: row.bio ?? null,
              user: {
                ...row.user,
                image: row.user.image ?? null
              }
            })
          )
        }
      : null,
    groupedPermissions: groupedPermissions ?? null,
    memberPermissions: memberPermissions ?? null,
    isLoading:
      (!convexAuthedQuerySkip && Boolean(clinicId) && memberRows === undefined) ||
      (!convexAuthedQuerySkip &&
        Boolean(clinicId) &&
        groupedPermissions === undefined) ||
      (!convexAuthedQuerySkip &&
        Boolean(clinicId) &&
        memberPermissions === undefined),
    searchQuery,
    setSearchQuery
  });

  return <StaffDetail staffDetail={staffDetail} />;
}
