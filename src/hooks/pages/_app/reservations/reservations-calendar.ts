import { useCallback, useEffect, useMemo, useState } from 'react';

import type {
  CalendarDoctor,
  CalendarEvent,
  CalendarUser,
  EventColor,
  VisibleHours,
  WorkingHours
} from '@/@types/common/big-calendar';
import {
  appointments,
  appointmentsByDateQueryOptions,
  appointmentsKeys
} from '@/api/appointments';
import type { AppointmentListResponse } from '@/api/appointments';
import { dentistsListQueryOptions } from '@/api/dentists';
import type { DentistListResponse } from '@/api/dentists';
import { patientsListQueryOptions } from '@/api/patients';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSearch } from '@tanstack/react-router';
import { addDays } from 'date-fns';
import { useTranslation } from 'react-i18next';

import { PERMISSIONS } from '@/constants/core/route-permissions';
import { usePermissions } from '@/hooks/common';
import {
  type AppointmentDetails,
  type AppointmentStatus,
  type CreateAppointmentDialogOpenOptions,
  type TransferAppointmentData,
  openCreateAppointmentWithValidation,
  useDialogsStore
} from '@/stores/dialogs';

const DOCTOR_COLORS = [
  '#4f46e5',
  '#059669',
  '#d97706',
  '#dc2626',
  '#7c3aed',
  '#0891b2',
  '#be185d',
  '#16a34a',
  '#ea580c',
  '#2563eb'
];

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

function mapApiStatusToDialogStatus(
  status: ApiAppointmentStatus
): AppointmentStatus {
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

function transformDentistToCalendarDoctor(
  dentist: ApiDentist,
  index: number
): CalendarDoctor {
  return {
    id: dentist.id,
    name: dentist.user?.name ?? 'Unknown',
    avatar: dentist.user?.image ?? null,
    specialty: dentist.specialization ?? '',
    color: generateDoctorColor(index)
  };
}

function transformAppointmentToCalendarEvent(
  appointment: ApiAppointment
): CalendarEvent {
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
    treatmentPlanId: appointment.treatmentPlanId ?? null,
    user: {
      id: appointment.dentist?.userId ?? '',
      name: appointment.dentist?.user?.name ?? '',
      picturePath: appointment.dentist?.user?.image ?? null
    },
    invoiceId: appointment.invoiceId ?? null,
    invoiceStatus: appointment.invoiceStatus ?? null
  };
}

const DEFAULT_VISIBLE_HOURS: VisibleHours = { from: 0, to: 24 };

const DEFAULT_WORKING_HOURS: WorkingHours = {
  0: { from: 9, to: 17 },
  1: { from: 9, to: 17 },
  2: { from: 9, to: 17 },
  3: { from: 9, to: 17 },
  4: { from: 9, to: 17 },
  5: { from: 9, to: 17 },
  6: { from: 9, to: 17 }
};

export type ReservationsCalendarHook = ReturnType<
  typeof useReservationsCalendar
>;

export function useReservationsCalendar() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [isFullScreen, setIsFullScreen] = useState(false);
  const openDialog = useDialogsStore((state) => state.open);
  const closeDialog = useDialogsStore((state) => state.close);
  const transferData = useDialogsStore((state) =>
    state.getData('transferAppointment')
  );
  const setExtras = useDialogsStore((state) => state.setExtras);
  const { dentistId } = useSearch({ from: '/_app/reservations' });
  const updateAppointment = appointments.useUpdateAppointment();
  const dentistsQuery = useQuery(dentistsListQueryOptions());
  const appointmentsQuery = useQuery({
    ...appointmentsByDateQueryOptions(selectedDate),
    placeholderData: (previousData) => previousData
  });
  const patientsQuery = useQuery(patientsListQueryOptions());
  const patientsCount = patientsQuery.data?.data?.length ?? 0;

  const { hasPermission } = usePermissions();
  const canCreateAppointment = hasPermission(PERMISSIONS.APPOINTMENTS_CREATE);
  const canUpdateAppointment = hasPermission(PERMISSIONS.APPOINTMENTS_UPDATE);

  const doctors = useMemo(() => {
    const allDoctors = (dentistsQuery.data?.data ?? []).map(
      transformDentistToCalendarDoctor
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

  const events = useMemo(() => {
    if (!appointmentsQuery.data) return [];
    return appointmentsQuery.data.data.map(transformAppointmentToCalendarEvent);
  }, [appointmentsQuery.data]);

  const users: CalendarUser[] = useMemo(() => {
    return doctors.map((doctor) => ({
      id: doctor.id,
      name: doctor.name,
      picturePath: doctor.avatar
    }));
  }, [doctors]);

  const handleSelectedDateChange = useCallback((date: Date) => {
    setSelectedDate(date);
  }, []);

  const handleFullScreenToggle = useCallback(() => {
    setIsFullScreen((prev) => !prev);
  }, []);

  const handleTimeSlotWithDoctorPress = useCallback(
    (date: Date, hour: number, minute: number, doctorId: string) => {
      openCreateAppointmentWithValidation(queryClient, t, {
        date,
        hour,
        minute,
        dentistId: doctorId
      } as CreateAppointmentDialogOpenOptions);
    },
    [queryClient, t]
  );

  const handleEventPress = useCallback(
    (event: CalendarEvent) => {
      if (event.treatmentPlanId && event.patientId) {
        useDialogsStore.getState().open('navigateToAppointment', event);
        return;
      }
      const apiAppointment = appointmentsQuery.data?.data.find(
        (a) => a.id === event.id
      );
      const status = apiAppointment?.status ?? 'scheduled';
      openDialog('appointmentDetails', {
        ...event,
        reservationId: String(event.id),
        status: mapApiStatusToDialogStatus(status),
        notes: apiAppointment?.notes ?? undefined,
        invoiceId: apiAppointment?.invoiceId ?? undefined,
        invoiceStatus: apiAppointment?.invoiceStatus ?? undefined
      } as AppointmentDetails);
    },
    [openDialog, appointmentsQuery.data]
  );
  const handleEventDrop = useCallback(
    (event: CalendarEvent, newStartDate: Date, newEndDate: Date) => {
      updateAppointment.mutate({
        appointmentId: String(event.id),
        body: {
          startTime: newStartDate.toISOString(),
          endTime: newEndDate.toISOString()
        }
      });
    },
    [updateAppointment]
  );
  const handleEventResize = useCallback(
    (event: CalendarEvent, newEndDate: Date) => {
      updateAppointment.mutate({
        appointmentId: String(event.id),
        body: {
          endTime: newEndDate.toISOString()
        }
      });
    },
    [updateAppointment]
  );
  const handleEventDoctorChange = useCallback(
    (
      event: CalendarEvent,
      newDoctorId: string,
      newStartDate: Date,
      newEndDate: Date
    ) => {
      const fromDoctor = doctors.find((d) => d.id === event.dentistId);
      const toDoctor = doctors.find((d) => d.id === newDoctorId);
      if (!fromDoctor || !toDoctor) return;
      openDialog('transferAppointment', {
        event,
        fromDoctor,
        toDoctor,
        newStartDate,
        newEndDate
      } as TransferAppointmentData);
    },
    [doctors, openDialog]
  );

  const confirmTransfer = useCallback(() => {
    const data = transferData;
    if (!data) return;
    setExtras('transferAppointment', { isTransferring: true });
    const appointmentId = String(data.event.id);
    const updates = {
      dentistId: data.toDoctor.id,
      startTime: data.newStartDate.toISOString(),
      endTime: data.newEndDate.toISOString()
    };
    queryClient.setQueriesData<AppointmentListResponse>(
      { queryKey: appointmentsKeys.lists() },
      (old) => {
        if (!old) return old;
        return {
          ...old,
          data: old.data.map((item) =>
            String(item.id) === appointmentId
              ? { ...item, ...updates, updatedAt: new Date().toISOString() }
              : item
          )
        };
      }
    );
    updateAppointment.mutate(
      { appointmentId, body: updates },
      {
        onSuccess: () => {
          closeDialog('transferAppointment');
        },
        onError: () => {
          setExtras('transferAppointment', { isTransferring: false });
          queryClient.invalidateQueries({ queryKey: appointmentsKeys.lists() });
        }
      }
    );
  }, [transferData, setExtras, closeDialog, updateAppointment, queryClient]);
  return {
    events,
    users,
    doctors,
    selectedDate,
    isFullScreen,
    visibleHours: DEFAULT_VISIBLE_HOURS,
    workingHours: DEFAULT_WORKING_HOURS,
    isLoading: appointmentsQuery.isLoading,
    handleSelectedDateChange,
    handleFullScreenToggle,
    handleTimeSlotWithDoctorPress: canCreateAppointment && patientsCount > 0
      ? handleTimeSlotWithDoctorPress
      : undefined,
    handleEventPress: canUpdateAppointment ? handleEventPress : undefined,
    handleEventDrop: canUpdateAppointment ? handleEventDrop : undefined,
    handleEventResize: canUpdateAppointment ? handleEventResize : undefined,
    handleEventDoctorChange: canUpdateAppointment
      ? handleEventDoctorChange
      : undefined,
    confirmTransfer,
    patientsCount
  };
}
