import { useCallback, useMemo } from 'react';

import { useQuery } from '@tanstack/react-query';
import { parseISO } from 'date-fns';

import type { CalendarEvent, EventColor } from '@/@types/common/big-calendar';
import { appointmentsByDateQueryOptions } from '@/api/appointments';
import type { AppointmentListResponse } from '@/api/appointments';
import {
  useAppointmentDetailsDialogStore,
  type AppointmentStatus
} from '@/stores/appointment-details-dialog';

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

function mapApiStatusToDialogStatus(status: ApiAppointmentStatus): AppointmentStatus {
  const statusMap: Record<ApiAppointmentStatus, AppointmentStatus> = {
    scheduled: 'registered',
    confirmed: 'confirmed',
    in_progress: 'confirmed',
    completed: 'completed',
    cancelled: 'cancelled',
    no_show: 'cancelled'
  };
  return statusMap[status] ?? 'registered';
}

type ApiAppointment = AppointmentListResponse['data'][number];

export interface TodayAppointment {
  id: string;
  patientName: string;
  startTime: Date;
  endTime: Date;
  treatment: string;
  status: ApiAppointmentStatus;
  raw: ApiAppointment;
}

function transformApiAppointmentToTodayAppointment(
  appointment: ApiAppointment
): TodayAppointment {
  const patientName = [appointment.patient?.firstName, appointment.patient?.lastName]
    .filter(Boolean)
    .join(' ')
    .trim() || 'Unknown Patient';

  return {
    id: appointment.id,
    patientName,
    startTime: parseISO(appointment.startTime),
    endTime: parseISO(appointment.endTime),
    treatment: appointment.notes ?? '',
    status: appointment.status,
    raw: appointment
  };
}

function transformToCalendarEvent(appointment: ApiAppointment): CalendarEvent {
  const patientName = [appointment.patient?.firstName, appointment.patient?.lastName]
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
    }
  };
}

export type TodayAppointmentsSectionHook = ReturnType<typeof useTodayAppointmentsSection>;

export function useTodayAppointmentsSection() {
  const appointmentDetailsStore = useAppointmentDetailsDialogStore();

  const appointmentsQuery = useQuery({
    ...appointmentsByDateQueryOptions(new Date(), { excludeFinished: true }),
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

      appointmentDetailsStore.open({
        ...calendarEvent,
        reservationId: String(calendarEvent.id),
        status: mapApiStatusToDialogStatus(apiAppointment.status),
        notes: apiAppointment.notes ?? undefined
      });
    },
    [appointmentDetailsStore, appointmentsQuery.data]
  );

  return {
    appointments,
    isLoading: appointmentsQuery.isLoading,
    isFetching: appointmentsQuery.isFetching,
    isEmpty: appointments.length === 0 && !appointmentsQuery.isLoading,
    handleAppointmentClick
  };
}
