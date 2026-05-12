import { useMemo } from 'react';
import { hooks as branchesHooks } from '@/lib/convex/data/branches';
import type {
  VisitStatus as ApiVisitStatus,
  VisitListResponse
} from '@/lib/convex/data/visits';
import { hooks as visitsHooks } from '@/lib/convex/data/visits';
import { addMinutes, format, isAfter, parseISO, startOfDay } from 'date-fns';
import { FALLBACK_VISIT_END_DURATION_MINUTES } from '@/constants/pages/_app/visits';
import {
  computeVisitLateByMinutes,
  isVisitLate
} from '@/utils/common/visit-status';

type ApiVisit = VisitListResponse['data'][number];

export type VisitStatus = ApiVisitStatus;

export type VisitDisplayStatus = VisitStatus;

export interface ScheduleVisit {
  id: string;
  startTime: Date;
  endTime: Date;
  title: string;
  treatmentInfo: string;
  branchName: string;
  status: VisitStatus;
  displayStatus: VisitDisplayStatus;
  isLate: boolean;
  isMultipleTreatments: boolean;
  invoiceId: string | null;
  mockInvoiceAmount: number;
  raw: ApiVisit;
}

export interface GroupedVisit {
  date: Date;
  visits: ScheduleVisit[];
}

interface ScheduleSectionData {
  count: number;
  groups: GroupedVisit[];
}

export interface SchedulePageResultHook {
  current: ScheduleSectionData;
  upcoming: ScheduleSectionData;
  finished: ScheduleSectionData;
  isLoading: boolean;
  isFetching: boolean;
}

function mockInvoiceAmountFromId(id: string) {
  let hash = 0;
  for (const char of id) {
    hash = (hash * 31 + char.charCodeAt(0)) % 1000;
  }

  const base = 80;
  const variance = 420;

  return base + (hash % variance);
}

function buildBranchNameMap(
  branches: { id: string; name?: string | null }[]
): Map<string, string> {
  const map = new Map<string, string>();
  branches.forEach((branch) => {
    if (branch.name) {
      map.set(branch.id, branch.name);
    }
  });

  return map;
}

function groupByDate(
  visits: ScheduleVisit[],
  options?: { direction?: 'asc' | 'desc' }
): GroupedVisit[] {
  const direction = options?.direction ?? 'asc';
  const map = new Map<string, { date: Date; visits: ScheduleVisit[] }>();

  visits.forEach((visit) => {
    const date = startOfDay(visit.startTime);
    const key = format(date, 'yyyy-MM-dd');
    const existing = map.get(key);
    if (!existing) {
      map.set(key, { date, visits: [visit] });

      return;
    }
    existing.visits.push(visit);
  });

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

function transformApiVisit(
  visit: ApiVisit,
  branchNameMap: Map<string, string>
): ScheduleVisit {
  const startSource = visit.scheduledAt ?? visit.createdAt;
  const startTime = parseISO(startSource);
  const endTime = visit.endTime
    ? parseISO(visit.endTime)
    : addMinutes(startTime, FALLBACK_VISIT_END_DURATION_MINUTES);

  const title = visit.title ?? visit.notes ?? 'Visit';
  const branchName = visit.branchId
    ? (branchNameMap.get(visit.branchId) ?? '')
    : '';

  const patientArrived = visit.patientArrived ?? !!visit.patientArrivedAt;
  const lateByMinutes = computeVisitLateByMinutes(
    visit.status,
    startTime,
    patientArrived,
    new Date(),
    endTime
  );
  const isLate = !patientArrived && isVisitLate(lateByMinutes);
  const displayStatus = visit.status;

  return {
    id: visit.id,
    startTime,
    endTime,
    title,
    treatmentInfo: visit.notes ?? '',
    branchName,
    status: visit.status,
    displayStatus,
    isLate,
    isMultipleTreatments: visit.toothTreatments.length > 1,
    invoiceId: visit.invoiceId ?? null,
    mockInvoiceAmount: mockInvoiceAmountFromId(visit.id),
    raw: visit
  };
}

export function useSchedulePage(): SchedulePageResultHook {
  const branchesQuery = branchesHooks.useGetBranches({ isActive: true });

  const queryNow = new Date();
  const today = startOfDay(queryNow);
  const start = new Date(today);
  start.setDate(start.getDate() - 7);
  const end = new Date(today);
  end.setDate(end.getDate() + 30);

  const visitsQuery = visitsHooks.useGetVisits(
    {
      start: start.toISOString(),
      end: end.toISOString()
    },
    {
      staleWhileRevalidate: true
    }
  );

  const branchNameMap = useMemo(() => {
    const branches = branchesQuery.data?.data ?? [];

    return buildBranchNameMap(branches);
  }, [branchesQuery.data?.data]);

  const scheduleVisits = useMemo(() => {
    const data = visitsQuery.data?.data ?? [];

    return data.map((visit) => transformApiVisit(visit, branchNameMap));
  }, [visitsQuery.data?.data, branchNameMap]);

  const sections = useMemo(() => {
    const now = new Date();
    const current = scheduleVisits.filter(
      (visit) => visit.displayStatus === 'in_progress'
    );

    const upcoming = scheduleVisits.filter(
      (visit) =>
        (visit.displayStatus === 'scheduled' ||
          visit.displayStatus === 'confirmed' ||
          visit.displayStatus === 'draft') &&
        isAfter(visit.startTime, now)
    );

    const finished = scheduleVisits.filter(
      (visit) =>
        visit.displayStatus === 'completed' ||
        visit.displayStatus === 'cancelled' ||
        visit.displayStatus === 'no_show'
    );

    return {
      current: {
        count: current.length,
        groups: groupByDate(current, { direction: 'asc' })
      },
      upcoming: {
        count: upcoming.length,
        groups: groupByDate(upcoming, { direction: 'asc' })
      },
      finished: {
        count: finished.length,
        groups: groupByDate(finished, { direction: 'desc' })
      }
    };
  }, [scheduleVisits]);

  return {
    ...sections,
    isLoading: visitsQuery.isLoading || branchesQuery.isLoading,
    isFetching: visitsQuery.isLoading
  };
}
