import { useCallback, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearch } from '@tanstack/react-router';
import { addDays, isToday, subDays } from 'date-fns';

import type {
  CalendarEvent,
  EventColor,
  VisibleHours,
  WorkingHours
} from '@/@types/common/big-calendar';
import { appointmentsByDateQueryOptions } from '@/api/appointments';
import type { AppointmentListResponse } from '@/api/appointments';
import { dentistsListQueryOptions } from '@/api/dentists';
import type { DentistListResponse } from '@/api/dentists';
import {
  useAppointmentDetailsDialogStore,
  type AppointmentStatus
} from '@/stores/appointment-details-dialog';

export interface Doctor {
  id: string;
  name: string;
  avatar: string | null;
  specialty: string;
  color: string;
}

const DOCTOR_COLORS = [
  '#4f46e5', // indigo
  '#059669', // emerald
  '#d97706', // amber
  '#dc2626', // red
  '#7c3aed', // violet
  '#0891b2', // cyan
  '#be185d', // pink
  '#16a34a', // green
  '#ea580c', // orange
  '#2563eb' // blue
];

const EMPTY_APPOINTMENTS: CalendarEvent[] = [];

function generateDoctorColor(index: number): string {
  return DOCTOR_COLORS[index % DOCTOR_COLORS.length];
}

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

type ApiDentist = DentistListResponse['data'][number];
type ApiAppointment = AppointmentListResponse['data'][number];

function transformDentistToDoctor(dentist: ApiDentist, index: number): Doctor {
  return {
    id: dentist.id,
    name: dentist.user?.name ?? 'Unknown',
    avatar: dentist.user?.image ?? null,
    specialty: dentist.specialization ?? '',
    color: generateDoctorColor(index)
  };
}

function transformAppointmentToCalendarEvent(appointment: ApiAppointment): CalendarEvent {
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

const DEFAULT_VISIBLE_HOURS: VisibleHours = { from: 0, to: 24 };

const DEFAULT_WORKING_HOURS: WorkingHours = {
  0: { from: 9, to: 17 },
  1: { from: 9, to: 17 },
  2: { from: 9, to: 17 },
  3: { from: 9, to: 17 },
  4: { from: 9, to: 17 },
  5: { from: 9, to: 14 },
  6: { from: 9, to: 17 }
};

export type DoctorScheduleCalendarHook = ReturnType<typeof useDoctorScheduleCalendar>;

export function useDoctorScheduleCalendar() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [hideEscapeHint, setHideEscapeHint] = useState(true);
  const appointmentDetailsStore = useAppointmentDetailsDialogStore();
  const { dentistId } = useSearch({ from: '/_app/reservations' });

  const dentistsQuery = useQuery(dentistsListQueryOptions());

  const appointmentsQuery = useQuery({
    ...appointmentsByDateQueryOptions(selectedDate),
    placeholderData: (previousData) => previousData
  });

  const doctors = useMemo(() => {
    const allDoctors = (dentistsQuery.data?.data ?? []).map(
      transformDentistToDoctor
    );
    if (!dentistId) {
      return allDoctors;
    }

    const selectedIndex = allDoctors.findIndex(
      (doctor) => doctor.id === dentistId
    );
    if (selectedIndex === -1) {
      return allDoctors;
    }

    const selectedDoctor = allDoctors[selectedIndex];
    return [
      selectedDoctor,
      ...allDoctors.slice(0, selectedIndex),
      ...allDoctors.slice(selectedIndex + 1)
    ];
  }, [dentistId, dentistsQuery.data]);

  const appointments = useMemo(() => {
    if (!appointmentsQuery.data) return [];
    return appointmentsQuery.data.data.map(transformAppointmentToCalendarEvent);
  }, [appointmentsQuery.data]);

  const isAppointmentsLoaded = appointmentsQuery.data !== undefined;

  const appointmentsByDoctorId = useMemo(() => {
    const result = new Map<string, CalendarEvent[]>();
    for (const appointment of appointments) {
      const dentistId = appointment.dentistId;
      if (!dentistId) continue;
      const existing = result.get(dentistId);
      if (existing) {
        existing.push(appointment);
        continue;
      }
      result.set(dentistId, [appointment]);
    }
    return result;
  }, [appointments]);

  const visibleHours = DEFAULT_VISIBLE_HOURS;
  const workingHours = DEFAULT_WORKING_HOURS;

  const hours = useMemo(() => {
    const result: number[] = [];
    for (let h = visibleHours.from; h <= visibleHours.to; h++) {
      result.push(h);
    }
    return result;
  }, [visibleHours]);

  const getAppointmentsByDoctor = useCallback(
    (doctorId: string) => {
      return appointmentsByDoctorId.get(doctorId) ?? EMPTY_APPOINTMENTS;
    },
    [appointmentsByDoctorId]
  );

  const doctorsWithoutAppointments = useMemo(() => {
    if (!isAppointmentsLoaded) return new Set<string>();
    const result = new Set<string>();
    for (const doctor of doctors) {
      if (!appointmentsByDoctorId.get(doctor.id)?.length) {
        result.add(doctor.id);
      }
    }
    return result;
  }, [appointmentsByDoctorId, doctors, isAppointmentsLoaded]);

  const goToToday = useCallback(() => {
    setSelectedDate(new Date());
  }, []);

  const goToPrevious = useCallback(() => {
    setSelectedDate((prev) => subDays(prev, 1));
  }, []);

  const goToNext = useCallback(() => {
    setSelectedDate((prev) => addDays(prev, 1));
  }, []);

  const toggleFullScreen = useCallback(() => {
    setIsFullScreen((prev) => !prev);
  }, []);

  const handleDateChange = useCallback((date: Date) => {
    setSelectedDate(date);
  }, []);

  const handleTimeSlotClick = useCallback(
    (_doctorId: string, _hour: number, _minute: number) => {
      // TODO: Implement time slot click handler
    },
    []
  );

  const handleAppointmentClick = useCallback(
    (appointment: CalendarEvent & { status?: ApiAppointmentStatus }) => {
      const apiAppointment = appointmentsQuery.data?.data.find(
        (a) => a.id === appointment.id
      );
      const status = apiAppointment?.status ?? 'scheduled';

      appointmentDetailsStore.open({
        ...appointment,
        reservationId: String(appointment.id),
        status: mapApiStatusToDialogStatus(status),
        notes: apiAppointment?.notes ?? undefined
      });
    },
    [appointmentDetailsStore, appointmentsQuery.data]
  );

  useEffect(() => {
    if (!isFullScreen) return;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, [isFullScreen]);

  useEffect(() => {
    if (!isFullScreen) return;
    const showTimer = setTimeout(() => setHideEscapeHint(false), 0);
    const hideTimer = setTimeout(() => setHideEscapeHint(true), 3000);

    return () => {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
    };
  }, [isFullScreen]);

  useEffect(() => {
    if (!isFullScreen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setIsFullScreen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFullScreen]);

  return {
    selectedDate,
    isSelectedDateToday: isToday(selectedDate),
    doctors,
    appointments,
    hours,
    visibleHours,
    workingHours,
    isLoading: appointmentsQuery.isLoading,
    isFetching: appointmentsQuery.isFetching,
    isAppointmentsLoaded,
    isFullScreen,
    hideEscapeHint,
    getAppointmentsByDoctor,
    doctorsWithoutAppointments,
    goToToday,
    goToPrevious,
    goToNext,
    toggleFullScreen,
    handleDateChange,
    handleTimeSlotClick,
    handleAppointmentClick
  };
}
