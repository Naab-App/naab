import { useCallback, useMemo, useState } from 'react';

import type {
  CalendarDoctor,
  CalendarEvent,
  CalendarUser,
  EventColor,
  VisibleHours,
  WorkingHours
} from '@/@types/common/big-calendar';
import { api } from '@/api';
import type { AppointmentListResponse } from '@/api/appointments';
import type { DentistListResponse } from '@/api/dentists';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';
import {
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
  | 'no_show'
  | 'late';

function mapStatusToColor(status: ApiAppointmentStatus): EventColor {
  const statusColorMap: Record<ApiAppointmentStatus, EventColor> = {
    scheduled: 'blue',
    confirmed: 'green',
    in_progress: 'purple',
    completed: 'gray',
    cancelled: 'red',
    no_show: 'orange',
    late: 'gray'
  };
  return statusColorMap[status] ?? 'blue';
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
    color: dentist.color ?? generateDoctorColor(index)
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
    title: appointment.title ?? null,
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
    invoiceStatus: appointment.invoiceStatus ?? null,
    isReadOnly: appointment.isReadOnly ?? false,
    readOnlyReasons: appointment.readOnlyReasons ?? [],
    visitId: appointment.visitId ?? null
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
  const navigate = useNavigate();
  const updateAppointment = api.appointments.hooks.useUpdateAppointment();
  const { hasPermission } = usePermissions();
  const canReadDentists = hasPermission(PERMISSIONS.DENTISTS_READ);
  const canReadPatients = hasPermission(PERMISSIONS.PATIENTS_READ);
  const canCreateAppointment = hasPermission(PERMISSIONS.APPOINTMENTS_CREATE);
  const canUpdateAppointment = hasPermission(PERMISSIONS.APPOINTMENTS_UPDATE);
  const appointmentsQuery = useQuery({
    ...api.appointments.queryOptions.byDateRange(selectedDate),
    placeholderData: (previousData) => previousData
  });

  const mustIncludeDentistIds = useMemo(() => {
    if (!appointmentsQuery.data) return '';
    return [
      ...new Set(appointmentsQuery.data.data.map((a) => a.dentistId))
    ].join(',');
  }, [appointmentsQuery.data]);

  const mustIncludePatientIds = useMemo(() => {
    if (!appointmentsQuery.data) return '';
    return [
      ...new Set(appointmentsQuery.data.data.map((a) => a.patientId))
    ].join(',');
  }, [appointmentsQuery.data]);

  const dentistsQuery = useQuery({
    ...api.dentists.queryOptions.list(
      mustIncludeDentistIds ? { mustInclude: mustIncludeDentistIds } : undefined
    ),
    enabled: canReadDentists
  });
  const patientsQuery = useQuery({
    ...api.patients.queryOptions.list(
      mustIncludePatientIds ? { mustInclude: mustIncludePatientIds } : undefined
    ),
    enabled: canReadPatients
  });
  const patientsCount = patientsQuery.data?.data?.length ?? 0;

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
      openCreateAppointmentWithValidation(
        queryClient,
        t,
        {
          date,
          hour,
          minute,
          dentistId: doctorId
        } as CreateAppointmentDialogOpenOptions,
        { canCreateAppointment }
      );
    },
    [canCreateAppointment, queryClient, t]
  );

  const handleEventPress = useCallback((event: CalendarEvent) => {
    useDialogsStore.getState().open('navigateToAppointment', event);
  }, []);
  const handleEventDrop = useCallback(
    (event: CalendarEvent, newStartDate: Date, newEndDate: Date) => {
      if (event.isReadOnly) return;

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
      if (event.isReadOnly) return;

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
      if (event.isReadOnly) return;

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

  const handleEventConfirm = useCallback(
    (event: CalendarEvent) => {
      if (event.isReadOnly) return;

      updateAppointment.mutate({
        appointmentId: String(event.id),
        body: { status: 'confirmed' }
      });
    },
    [updateAppointment]
  );

  const handleMarkLate = useCallback(
    (event: CalendarEvent) => {
      if (event.isReadOnly) return;

      const isLate = event.color === 'gray';
      updateAppointment.mutate({
        appointmentId: String(event.id),
        body: {
          status: isLate ? 'scheduled' : 'late'
        } as Parameters<typeof updateAppointment.mutate>[0]['body']
      });
    },
    [updateAppointment]
  );

  const handleShowDetails = useCallback(
    (event: CalendarEvent) => {
      if (!event.patientId || !event.visitId) return;

      navigate({
        to: '/patients/$patientId',
        params: { patientId: event.patientId },
        search: { tab: 'teeth-diagram', visitId: event.visitId }
      });
    },
    [navigate]
  );

  const handleViewPatientPress = useCallback(
    (event: CalendarEvent) => {
      if (!event.patientId) return;

      navigate({
        to: '/patients/$patientId',
        params: { patientId: event.patientId }
      });
    },
    [navigate]
  );

  const confirmTransfer = useCallback(() => {
    const data = transferData;
    if (!data) return;
    if (data.event.isReadOnly) return;

    setExtras('transferAppointment', { isTransferring: true });
    const appointmentId = String(data.event.id);
    const updates = {
      dentistId: data.toDoctor.id,
      startTime: data.newStartDate.toISOString(),
      endTime: data.newEndDate.toISOString()
    };
    queryClient.setQueriesData<AppointmentListResponse>(
      { queryKey: api.appointments.keys.lists() },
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
          queryClient.invalidateQueries({
            queryKey: api.appointments.keys.lists()
          });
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
    handleTimeSlotWithDoctorPress,
    handleEventPress: canUpdateAppointment ? handleEventPress : undefined,
    handleEventConfirm: canUpdateAppointment ? handleEventConfirm : undefined,
    handleMarkLate: canUpdateAppointment ? handleMarkLate : undefined,
    handleShowDetails: handleShowDetails,
    handleViewPatientPress: hasPermission(PERMISSIONS.PATIENTS_READ)
      ? handleViewPatientPress
      : undefined,
    handleEventDrop: canUpdateAppointment ? handleEventDrop : undefined,
    handleEventResize: canUpdateAppointment ? handleEventResize : undefined,
    handleEventDoctorChange: canUpdateAppointment
      ? handleEventDoctorChange
      : undefined,
    confirmTransfer,
    patientsCount
  };
}
