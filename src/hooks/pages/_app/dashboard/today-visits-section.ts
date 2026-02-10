import { useCallback, useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';
import { addMinutes, parseISO } from 'date-fns';

import type { CalendarEvent } from '@/@types/common/big-calendar';
import { api } from '@/api';
import type { VisitListResponse, VisitStatus } from '@/api/visits/types';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';
import { useDialogsStore } from '@/stores/dialogs';
import { isVisitLate, mapVisitStatusToColor } from '@/utils/common';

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
  const startTime = visit.scheduledAt ? parseISO(visit.scheduledAt) : new Date();
  const endTime = visit.endTime ? parseISO(visit.endTime) : addMinutes(startTime, 30);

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

function transformToCalendarEvent(visit: ApiVisit): CalendarEvent {
  const patientName = visit.title ?? 'Unknown Patient';
  const late = isVisitLate(visit.status, visit.scheduledAt);
  const startDate = visit.scheduledAt ?? new Date().toISOString();
  const endDate =
    visit.endTime ?? addMinutes(new Date(startDate), 30).toISOString();

  return {
    id: visit.id,
    startDate,
    endDate,
    patientName,
    color: late ? 'orange' : mapVisitStatusToColor(visit.status),
    description: visit.notes ?? '',
    dentistId: visit.dentistId,
    patientId: visit.patientId,
    user: {
      id: visit.dentistId,
      name: visit.dentistName ?? '',
      picturePath: null
    },
    visitId: visit.id,
    isLate: late
  };
}

export type TodayVisitsSectionHook = ReturnType<typeof useTodayVisitsSection>;

export function useTodayVisitsSection() {
  const openDialog = useDialogsStore((state) => state.open);
  const { hasPermission, dentistId } = usePermissions();
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0]!, []);

  const canRead = hasPermission(PERMISSIONS.VISITS_READ);

  const visitsQuery = useQuery({
    ...api.visits.queryOptions.byDate({
      date: todayStr,
      excludeFinished: true,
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
      .sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
  }, [visitsQuery.data]);

  const handleVisitClick = useCallback(
    (visit: TodayVisit) => {
      const apiVisit = visitsQuery.data?.data.find((v) => v.id === visit.id);
      if (!apiVisit) return;

      const calendarEvent = transformToCalendarEvent(apiVisit);
      openDialog('navigateToVisit', calendarEvent);
    },
    [openDialog, visitsQuery.data]
  );

  return {
    visits,
    isFetching: visitsQuery.isFetching,
    isEmpty: visits.length === 0,
    handleVisitClick
  };
}
