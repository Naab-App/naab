import { useMemo } from 'react';
import { hooks as branchesHooks } from '@/lib/convex/data/branches';
import { hooks as visitsHooks } from '@/lib/convex/data/visits';
import { startOfDay } from 'date-fns';
import { useTranslation } from 'react-i18next';
import {
  SCHEDULE_VISITS_FUTURE_DAYS,
  SCHEDULE_VISITS_PAST_DAYS
} from '@/constants/pages/_app/schedule';
import {
  buildBranchNameMap,
  buildScheduleVisitSections,
  transformVisitListItemToScheduleVisit
} from '@/utils/pages/_app/schedule/schedule-visits';

export type {
  GroupedVisit,
  ScheduleVisit
} from '@/utils/pages/_app/schedule/schedule-visits';

export type SchedulePageResultHook = ReturnType<typeof useSchedulePage>;

export function useSchedulePage(): SchedulePageResultHook {
  const { t } = useTranslation();
  const branchesQuery = branchesHooks.useGetBranches({ isActive: true });

  const queryRange = useMemo(() => {
    const today = startOfDay(new Date());
    const start = new Date(today);
    start.setDate(start.getDate() - SCHEDULE_VISITS_PAST_DAYS);
    const end = new Date(today);
    end.setDate(end.getDate() + SCHEDULE_VISITS_FUTURE_DAYS);

    return {
      start: start.toISOString(),
      end: end.toISOString()
    };
  }, []);

  const visitsQuery = visitsHooks.useGetVisits(queryRange, {
    staleWhileRevalidate: true
  });

  const untitledVisitLabel = t('bigCalendar.untitledVisit');

  const branchNameMap = useMemo(() => {
    const branches = branchesQuery.data?.data ?? [];

    return buildBranchNameMap(branches);
  }, [branchesQuery.data?.data]);

  const scheduleVisits = useMemo(() => {
    const data = visitsQuery.data?.data ?? [];
    const now = new Date();

    return data.map((visit) =>
      transformVisitListItemToScheduleVisit(visit, branchNameMap, {
        now,
        untitledVisitLabel
      })
    );
  }, [
    branchNameMap,
    untitledVisitLabel,
    visitsQuery.data?.data
  ]);

  const sections = useMemo(
    () => buildScheduleVisitSections(scheduleVisits, new Date()),
    [scheduleVisits]
  );

  return {
    ...sections,
    isLoading: visitsQuery.isLoading || branchesQuery.isLoading,
    isFetching: visitsQuery.isFetching || branchesQuery.isFetching
  };
}
