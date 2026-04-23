import { useState } from 'react';
import type { Id } from '@convex-be/_generated/dataModel';
import { api as convexApi } from '@/lib/convex/api';
import { useParams } from '@tanstack/react-router';
import { useQuery } from '@/lib/convex/convex-react-bindings';
import { StaffDetail } from '@/components/pages/_app/staff-detail/staff-detail';
import { useStaffDetail } from '@/hooks/pages/_app/staff-detail/staff-detail';
import type { ConvexDentistDto } from '@/lib/convex/api';

export function StaffDetailPage() {
  const { memberId: memberIdParam } = useParams({ from: '/_app/staff_/$memberId' });
  const memberId = memberIdParam as Id<'clinicMembers'>;
  const [searchQuery, setSearchQuery] = useState('');
  const activeClinic = useQuery(convexApi.clinics.getActive, {});
  const clinicId = activeClinic?.id ?? null;
  const memberRows = useQuery(
    convexApi.clinicMembers.list,
    !clinicId ? 'skip' : {}
  );
  const dentistsData = useQuery(
    convexApi.dentists.list,
    !clinicId ? 'skip' : { page: 1, limit: 100 }
  );
  const groupedPermissions = useQuery(
    convexApi.memberPermissions.getGrouped,
    !clinicId ? 'skip' : {}
  );
  const memberPermissions = useQuery(
    convexApi.memberPermissions.getMember,
    !clinicId ? 'skip' : { memberId }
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
      (Boolean(clinicId) && memberRows === undefined) ||
      (Boolean(clinicId) && groupedPermissions === undefined) ||
      (Boolean(clinicId) && memberPermissions === undefined),
    searchQuery,
    setSearchQuery
  });

  return <StaffDetail staffDetail={staffDetail} />;
}
