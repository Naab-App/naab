import { useCallback, useMemo } from 'react';

import type { CalendarEvent, EventColor } from '@/@types/common/big-calendar';
import { api } from '@/api';
import type { VisitListResponse, VisitStatus } from '@/api/visits/types';
import { useQuery } from '@tanstack/react-query';
import { parseISO } from 'date-fns';

import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';
import { useDialogsStore } from '@/stores/dialogs';

function mapStatusToColor(status: VisitStatus): EventColor {
  const statusColorMap: Record<VisitStatus, EventColor> = {
    draft: 'gray',
    scheduled: 'blue',
    confirmed: 'green',
    in_progress: 'purple',
    completed: 'gray',
    cancelled: 'red',
    no_show: 'orange',
    late: 'orange'
  };
  return statusColorMap[status] ?? 'blue';
}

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

function transformApiVisitToTodayVisit(
  visit: ApiVisit
): TodayVisit {
  const patientName = visit.title ?? 'Unknown Patient';
  const dentistName = visit.dentistName ?? '';

  return {
    id: visit.id,
    patientName,
    dentistName,
    startTime: visit.scheduledAt ? parseISO(visit.scheduledAt) : new Date(),
    endTime: visit.endTime ? parseISO(visit.endTime) : new Date(),
    treatment: visit.notes ?? '',
    status: visit.status,
    raw: visit
  };
}

function transformToCalendarEvent(visit: ApiVisit): CalendarEvent {
  const patientName = visit.title ?? 'Unknown Patient';

  return {
    id: visit.id,
    startDate: visit.scheduledAt ?? new Date().toISOString(),
    endDate: visit.endTime ?? new Date().toISOString(),
    patientName,
    color: mapStatusToColor(visit.status),
    description: visit.notes ?? '',
    dentistId: visit.dentistId,
    patientId: visit.patientId,
    user: {
      id: visit.dentistId,
      name: visit.dentistName ?? '',
      picturePath: null
    },
    visitId: visit.id
  };
}

export type TodayVisitsSectionHook = ReturnType<
  typeof useTodayVisitsSection
>;

export function useTodayVisitsSection() {
  const openDialog = useDialogsStore((state) => state.open);
  const { hasPermission, dentistId } = usePermissions();
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0]!;

  const visitsQuery = useQuery({
    ...api.visits.queryOptions.byDate({
      date: todayStr,
      excludeFinished: true,
      dentistId: dentistId ?? undefined
    }),
    enabled: !!dentistId && hasPermission(PERMISSIONS.VISITS_READ),
    placeholderData: (previousData) => previousData
  });

  const visits = useMemo(() => {
    if (!visitsQuery.data) return [];
    const now = new Date();
    return visitsQuery.data.data
      .map(transformApiVisitToTodayVisit)
      .filter(
        (v) =>
          v.status !== 'cancelled' &&
          v.status !== 'no_show' &&
          v.status !== 'completed' &&
          v.startTime >= now
      )
      .sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
  }, [visitsQuery.data]);

  const handleVisitClick = useCallback(
    (visit: TodayVisit) => {
      const apiVisit = visitsQuery.data?.data.find(
        (v) => v.id === visit.id
      );
      if (!apiVisit) return;

      const calendarEvent = transformToCalendarEvent(apiVisit);
      openDialog('navigateToVisit', calendarEvent);
    },
    [openDialog, visitsQuery.data]
  );

  const isLoading =
    !!dentistId && visitsQuery.isLoading;
  return {
    visits,
    isLoading,
    isFetching: visitsQuery.isFetching,
    isEmpty: visits.length === 0 && !isLoading,
    handleVisitClick
  };
}
