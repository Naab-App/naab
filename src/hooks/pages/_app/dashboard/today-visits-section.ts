import { useCallback, useEffect, useMemo, useState } from 'react';

import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { addMinutes, parseISO } from 'date-fns';

import { api } from '@/api';
import type { VisitListResponse, VisitStatus } from '@/api/visits/types';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';

type ApiVisit = VisitListResponse['data'][number];

export interface TodayVisit {
  id: string;
  patientName: string;
  dentistName: string;
  startTime: Date;
  endTime: Date;
  treatment: string;
  status: VisitStatus;
  raw: ApiVisit;
}

function transformApiVisitToTodayVisit(visit: ApiVisit): TodayVisit {
  const patientName = visit.title ?? '';
  const dentistName = visit.dentistName ?? '';
  const startTime = visit.scheduledAt
    ? parseISO(visit.scheduledAt)
    : new Date();
  const endTime = visit.endTime
    ? parseISO(visit.endTime)
    : addMinutes(startTime, 30);

  return {
    id: visit.id,
    patientName,
    dentistName,
    startTime,
    endTime,
    treatment: visit.notes ?? '',
    status: visit.status,
    raw: visit
  };
}

export type TodayVisitsSectionHook = ReturnType<typeof useTodayVisitsSection>;

export function useTodayVisitsSection() {
  const navigate = useNavigate();
  const { hasPermission, dentistId } = usePermissions();
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [now, setNow] = useState(() => Date.now());

  const canRead = hasPermission(PERMISSIONS.VISITS_READ);

  const visitsQuery = useQuery({
    ...api.visits.queryOptions.byDate({
      date: todayStr,
      excludeFinished: true,
      upcomingOnly: true,
      dentistId: dentistId ?? undefined
    }),
    enabled: canRead,
    placeholderData: (previousData) => previousData
  });

  const visits = useMemo(() => {
    if (!visitsQuery.data) return [];
    return visitsQuery.data.data
      .filter(
        (v) =>
          v.status !== 'cancelled' &&
          v.status !== 'no_show' &&
          v.status !== 'completed'
      )
      .map(transformApiVisitToTodayVisit)
      .filter((v) => v.startTime.getTime() > now)
      .sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
  }, [visitsQuery.data, now]);

  useEffect(() => {
    if (visits.length === 0) return;

    const nextVisitStartTime = visits[0]?.startTime.getTime();
    if (!nextVisitStartTime) return;

    const timeUntilNextStart = nextVisitStartTime - Date.now();
    if (timeUntilNextStart <= 0) {
      setNow(Date.now());
      return;
    }

    const timerId = setTimeout(() => {
      setNow(Date.now());
    }, timeUntilNextStart + 100);

    return () => clearTimeout(timerId);
  }, [visits]);

  const handleVisitClick = useCallback(
    (visit: TodayVisit) => {
      const apiVisit = visitsQuery.data?.data.find((v) => v.id === visit.id);
      if (!apiVisit?.patientId) return;

      navigate({
        to: '/patients/$patientId',
        params: { patientId: apiVisit.patientId },
        search: { tab: 'teeth-diagram', visitId: apiVisit.id }
      });
    },
    [navigate, visitsQuery.data]
  );

  return {
    visits,
    isFetching: visitsQuery.isFetching,
    isEmpty: visits.length === 0,
    handleVisitClick
  };
}
