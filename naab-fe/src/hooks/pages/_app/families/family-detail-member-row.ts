import type { FamilyMember } from '@/lib/convex/data/families/types';
import type { FamilyDetailMemberSpecificTabFilter } from '@/schemas/routes/_app/family-detail';

export interface FamilyDetailMemberRow {
  id: string;
  customId: string | null;
  name: string;
  phone: string | null;
  email: string | null;
  avatar: string | null;
  totalInvoiced: number;
  totalPaid: number;
  totalUnpaid: number;
  visitCount: number;
  lastVisitAt: string | null;
  isHead: boolean;
  tabFilters: FamilyDetailMemberSpecificTabFilter[];
}

export const FAMILY_DETAIL_MEMBER_SEARCH_FIELDS: (keyof FamilyDetailMemberRow)[] =
  ['name', 'phone', 'email'];

interface WeekRange {
  start: Date;
  end: Date;
}

function isDateInRange(value: string | null, range: WeekRange): boolean {
  if (!value) {
    return false;
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return false;
  }

  return date >= range.start && date <= range.end;
}

function toMemberRow(
  member: FamilyMember,
  currentWeekRange: WeekRange
): FamilyDetailMemberRow {
  const tabFilters: FamilyDetailMemberSpecificTabFilter[] = [];
  if (member.totalUnpaid > 0) {
    tabFilters.push('outstanding');
  }
  if (isDateInRange(member.lastVisitAt, currentWeekRange)) {
    tabFilters.push('recentVisits');
  }

  return {
    id: member.id,
    customId: member.customId,
    name: member.fullName,
    phone: member.phone,
    email: member.email,
    avatar: member.photoUrl,
    totalInvoiced: member.totalInvoiced,
    totalPaid: member.totalPaid,
    totalUnpaid: member.totalUnpaid,
    visitCount: member.visitCount,
    lastVisitAt: member.lastVisitAt,
    isHead: member.isHead,
    tabFilters
  };
}

export function getFamilyDetailCurrentWeekRange(): WeekRange {
  const end = new Date();
  const start = new Date(end);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - start.getDay());

  return { start, end };
}

export function mapFamilyMembersToRows(
  members: FamilyMember[],
  currentWeekRange: WeekRange
): FamilyDetailMemberRow[] {
  return members.map((member) => toMemberRow(member, currentWeekRange));
}
