import type { VisitListItem, VisitStatus } from '@/lib/convex/data/visits';
import { addMinutes, format, isAfter, parseISO, startOfDay } from 'date-fns';
import { FALLBACK_VISIT_END_DURATION_MINUTES } from '@/constants/pages/_app/visits';
import {
  computeVisitLateByMinutes,
  isVisitLate
} from '@/utils/common/visit-status';

const CURRENT_STATUSES = new Set<VisitStatus>(['in_progress']);
const UPCOMING_STATUSES = new Set<VisitStatus>([
  'scheduled',
  'confirmed',
  'draft'
]);
const FINISHED_STATUSES = new Set<VisitStatus>([
  'completed',
  'cancelled',
  'no_show'
]);

export interface ScheduleVisit {
  id: string;
  startTime: Date;
  endTime: Date;
  title: string;
  treatmentInfo: string;
  branchName: string;
  status: VisitStatus;
  displayStatus: VisitStatus;
  isLate: boolean;
  isMultipleTreatments: boolean;
  invoiceId: string | null;
  mockInvoiceAmount: number;
  raw: VisitListItem;
}

export interface GroupedVisit {
  date: Date;
  visits: ScheduleVisit[];
}

export interface ScheduleSectionData {
  count: number;
  groups: GroupedVisit[];
}

export interface ScheduleVisitSections {
  current: ScheduleSectionData;
  upcoming: ScheduleSectionData;
  finished: ScheduleSectionData;
}

function placeholderInvoiceAmountFromVisitId(id: string) {
  let hash = 0;
  for (const char of id) {
    hash = (hash * 31 + char.charCodeAt(0)) % 1000;
  }

  const base = 80;
  const variance = 420;

  return base + (hash % variance);
}

export function buildBranchNameMap(
  branches: { id: string; name?: string | null }[]
): Map<string, string> {
  const map = new Map<string, string>();
  for (const branch of branches) {
    if (branch.name) {
      map.set(branch.id, branch.name);
    }
  }

  return map;
}

function groupScheduleVisitsByDate(
  visits: ScheduleVisit[],
  options?: { direction?: 'asc' | 'desc' }
): GroupedVisit[] {
  const direction = options?.direction ?? 'asc';
  const map = new Map<string, { date: Date; visits: ScheduleVisit[] }>();

  for (const visit of visits) {
    const date = startOfDay(visit.startTime);
    const key = format(date, 'yyyy-MM-dd');
    const existing = map.get(key);
    if (!existing) {
      map.set(key, { date, visits: [visit] });
      continue;
    }
    existing.visits.push(visit);
  }

  return Array.from(map.values())
    .map((group) => ({
      date: group.date,
      visits: [...group.visits].sort(
        (a, b) => a.startTime.getTime() - b.startTime.getTime()
      )
    }))
    .sort((a, b) =>
      direction === 'asc'
        ? a.date.getTime() - b.date.getTime()
        : b.date.getTime() - a.date.getTime()
    );
}

export function transformVisitListItemToScheduleVisit(
  visit: VisitListItem,
  branchNameMap: Map<string, string>,
  options: { now: Date; untitledVisitLabel: string }
): ScheduleVisit {
  const startSource = visit.scheduledAt ?? visit.createdAt;
  const startTime = parseISO(startSource);
  const endTime = visit.endTime
    ? parseISO(visit.endTime)
    : addMinutes(startTime, FALLBACK_VISIT_END_DURATION_MINUTES);

  const title =
    visit.title ?? visit.notes ?? options.untitledVisitLabel;
  const branchName = visit.branchId
    ? (branchNameMap.get(visit.branchId) ?? '')
    : '';

  const patientArrived = visit.patientArrived ?? !!visit.patientArrivedAt;
  const lateByMinutes = computeVisitLateByMinutes(
    visit.status,
    startTime,
    patientArrived,
    options.now,
    endTime
  );
  const isLate = !patientArrived && isVisitLate(lateByMinutes);

  return {
    id: visit.id,
    startTime,
    endTime,
    title,
    treatmentInfo: visit.notes ?? '',
    branchName,
    status: visit.status,
    displayStatus: visit.status,
    isLate,
    isMultipleTreatments: visit.toothTreatments.length > 1,
    invoiceId: visit.invoiceId ?? null,
    mockInvoiceAmount: placeholderInvoiceAmountFromVisitId(visit.id),
    raw: visit
  };
}

function partitionScheduleVisits(
  visits: ScheduleVisit[],
  now: Date
): Pick<ScheduleVisitSections, 'current' | 'upcoming' | 'finished'> {
  const current: ScheduleVisit[] = [];
  const upcoming: ScheduleVisit[] = [];
  const finished: ScheduleVisit[] = [];

  for (const visit of visits) {
    if (CURRENT_STATUSES.has(visit.status)) {
      current.push(visit);
      continue;
    }
    if (
      UPCOMING_STATUSES.has(visit.status) &&
      isAfter(visit.startTime, now)
    ) {
      upcoming.push(visit);
      continue;
    }
    if (FINISHED_STATUSES.has(visit.status)) {
      finished.push(visit);
    }
  }

  return { current, upcoming, finished };
}

export function buildScheduleVisitSections(
  visits: ScheduleVisit[],
  now: Date
): ScheduleVisitSections {
  const { current, upcoming, finished } = partitionScheduleVisits(
    visits,
    now
  );

  return {
    current: {
      count: current.length,
      groups: groupScheduleVisitsByDate(current, { direction: 'asc' })
    },
    upcoming: {
      count: upcoming.length,
      groups: groupScheduleVisitsByDate(upcoming, { direction: 'asc' })
    },
    finished: {
      count: finished.length,
      groups: groupScheduleVisitsByDate(finished, { direction: 'desc' })
    }
  };
}
