import type { FamilyMember } from '@/lib/convex/data/families/types';
import type { FamilyDetailMemberSpecificTabFilter } from '@/schemas/routes/_app/family-detail';
import { formatDate } from '@/utils/common/date-format';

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

interface WeekRange {
  start: Date;
  end: Date;
}

export function formatInteger(value: number): string {
  return value.toLocaleString('en-US', {
    maximumFractionDigits: 0
  });
}

export function formatNullableDate(language: string, value: string | null): string {
  return value ? formatDate(language, value) : '-';
}

export function getCurrentWeekRange(): WeekRange {
  const end = new Date();
  const start = new Date(end);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - start.getDay());

  return { start, end };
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

export function toMemberRow(
  member: FamilyMember,
  currentWeekRange: WeekRange
): FamilyDetailMemberRow {
  const hasOutstandingBalance = member.totalUnpaid > 0;
  const hasRecentVisitThisWeek = isDateInRange(
    member.lastVisitAt,
    currentWeekRange
  );
  const tabFilters: FamilyDetailMemberSpecificTabFilter[] = [];
  if (hasOutstandingBalance) {
    tabFilters.push('outstanding');
  }
  if (hasRecentVisitThisWeek) {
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
