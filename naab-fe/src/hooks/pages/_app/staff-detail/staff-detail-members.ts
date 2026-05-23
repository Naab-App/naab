import type { DentistListItem } from '@/lib/convex/data/dentists/types';

interface StaffDetailMemberSource {
  id: string;
  userId: string;
  role: string;
  user: {
    name: string;
    email: string;
    image: string | null;
  };
}

export interface StaffMemberForList {
  id: string;
  userId: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  isDentist: boolean;
  color: string | null;
}

function buildDentistByUserIdMap(dentistsData: { data: DentistListItem[] } | null) {
  const dentistsArray = Array.isArray(dentistsData?.data) ? dentistsData.data : [];

  return new Map(
    dentistsArray.map((dentist) => [
      String(dentist.userId),
      { color: dentist.color ?? null }
    ])
  );
}

export function buildStaffMembersForList(
  membersData: StaffDetailMemberSource[],
  dentistsData: { data: DentistListItem[] } | null
): StaffMemberForList[] {
  const dentistByUserId = buildDentistByUserIdMap(dentistsData);

  return membersData.map((member) => {
    const dentist = dentistByUserId.get(member.userId);

    return {
      id: member.id,
      userId: member.userId,
      name: member.user.name,
      email: member.user.email,
      image: member.user.image,
      role: member.role,
      isDentist: !!dentist,
      color: dentist?.color ?? null
    };
  });
}

export function filterStaffMembersForList(
  members: StaffMemberForList[],
  searchQuery: string
) {
  const needle = searchQuery.trim().toLowerCase();

  return members.filter((member) => {
    if (member.role === 'owner') {
      return false;
    }
    if (!needle) {
      return true;
    }

    return (
      member.name.toLowerCase().includes(needle) ||
      member.email.toLowerCase().includes(needle)
    );
  });
}
