import { useCallback, useMemo } from 'react';

import type { CalendarEvent, EventColor } from '@/@types/common/big-calendar';
import { api } from '@/api';
import type { AppointmentListResponse } from '@/api/appointments';
import { useQuery } from '@tanstack/react-query';
import { parseISO } from 'date-fns';

import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';
import { useSession } from '@/hooks/common/use-session';
import { useDialogsStore } from '@/stores/dialogs';

type ApiAppointmentStatus =
  | 'scheduled'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'no_show';

function mapStatusToColor(status: ApiAppointmentStatus): EventColor {
  const statusColorMap: Record<ApiAppointmentStatus, EventColor> = {
    scheduled: 'blue',
    confirmed: 'green',
    in_progress: 'purple',
    completed: 'gray',
    cancelled: 'red',
    no_show: 'orange'
  };
  return statusColorMap[status] ?? 'blue';
}

type ApiAppointment = AppointmentListResponse['data'][number];

export interface TodayAppointment {
  id: string;
  patientName: string;
  dentistName: string;
  startTime: Date;
  endTime: Date;
  treatment: string;
  status: ApiAppointmentStatus;
  raw: ApiAppointment;
}

function transformApiAppointmentToTodayAppointment(
  appointment: ApiAppointment
): TodayAppointment {
  const patientName =
    [appointment.patient?.firstName, appointment.patient?.lastName]
      .filter(Boolean)
      .join(' ')
      .trim() || 'Unknown Patient';
  const dentistName = appointment.dentist?.user?.name ?? '';

  return {
    id: appointment.id,
    patientName,
    dentistName,
    startTime: parseISO(appointment.startTime),
    endTime: parseISO(appointment.endTime),
    treatment: appointment.notes ?? '',
    status: appointment.status,
    raw: appointment
  };
}

function transformToCalendarEvent(appointment: ApiAppointment): CalendarEvent {
  const patientName =
    [appointment.patient?.firstName, appointment.patient?.lastName]
      .filter(Boolean)
      .join(' ')
      .trim() || 'Unknown Patient';

  return {
    id: appointment.id,
    startDate: appointment.startTime,
    endDate: appointment.endTime,
    patientName,
    color: mapStatusToColor(appointment.status),
    description: appointment.notes ?? '',
    dentistId: appointment.dentistId,
    patientId: appointment.patientId,
    user: {
      id: appointment.dentist?.userId ?? '',
      name: appointment.dentist?.user?.name ?? '',
      picturePath: appointment.dentist?.user?.image ?? null
    },
    treatmentPlanId: appointment.treatmentPlanId ?? null
  };
}

export type TodayAppointmentsSectionHook = ReturnType<
  typeof useTodayAppointmentsSection
>;

export function useTodayAppointmentsSection() {
  const openDialog = useDialogsStore((state) => state.open);
  const sessionQuery = useSession();
  const currentUserId = sessionQuery.data?.user?.id;
  const { hasPermission } = usePermissions();
  const canReadDentists = hasPermission(PERMISSIONS.DENTISTS_READ);
  const dentistsQuery = useQuery({
    ...api.dentists.queryOptions.list(),
    staleTime: Infinity,
    enabled: canReadDentists
  });
  const myDentistId = useMemo(() => {
    if (!currentUserId || !dentistsQuery.data?.data) return undefined;
    const myDentist = dentistsQuery.data.data.find(
      (dentist) => dentist.userId === currentUserId
    );
    return myDentist?.id;
  }, [currentUserId, dentistsQuery.data?.data]);
  const appointmentsQuery = useQuery({
    ...api.appointments.queryOptions.byDate(new Date(), {
      excludeFinished: true,
      dentistId: myDentistId
    }),
    enabled: !!myDentistId,
    placeholderData: (previousData) => previousData
  });

  const appointments = useMemo(() => {
    if (!appointmentsQuery.data) return [];
    const now = new Date();
    return appointmentsQuery.data.data
      .map(transformApiAppointmentToTodayAppointment)
      .filter(
        (apt) =>
          apt.status !== 'cancelled' &&
          apt.status !== 'no_show' &&
          apt.status !== 'completed' &&
          apt.startTime >= now
      )
      .sort((a, b) => a.startTime.getTime() - b.startTime.getTime());
  }, [appointmentsQuery.data]);

  const handleAppointmentClick = useCallback(
    (appointment: TodayAppointment) => {
      const apiAppointment = appointmentsQuery.data?.data.find(
        (a) => a.id === appointment.id
      );
      if (!apiAppointment) return;

      const calendarEvent = transformToCalendarEvent(apiAppointment);
      openDialog('navigateToAppointment', calendarEvent);
    },
    [openDialog, appointmentsQuery.data]
  );

  const isLoading =
    dentistsQuery.isLoading || (!!myDentistId && appointmentsQuery.isLoading);
  return {
    appointments,
    isLoading,
    isFetching: appointmentsQuery.isFetching,
    isEmpty: appointments.length === 0 && !isLoading,
    handleAppointmentClick
  };
}
