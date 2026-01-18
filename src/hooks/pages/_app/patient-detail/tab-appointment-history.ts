import { useCallback, useMemo, useState } from 'react';

import type {
  CalendarDoctor,
  CalendarEvent,
  CalendarUser,
  CalendarView,
  RangeDays
} from '@/@types/common/big-calendar';
import { patients as patientsApi, patientsKeys } from '@/api/patients';
import type { PatientAppointmentsResponse } from '@/api/patients/types';
import { useQueryClient } from '@tanstack/react-query';
import { endOfMonth, startOfMonth } from 'date-fns';
import { useTranslation } from 'react-i18next';

import { useTransferAppointmentDialogStore } from '@/stores/transfer-appointment-dialog';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import {
  getRangeEndDate,
  getRangeStartDate
} from '@/utils/common/big-calendar';
import { handleApiError } from '@/utils/common/handle-api-error';

type AppointmentStatus = PatientAppointmentsResponse['data'][number]['status'];

interface OptimisticUpdateContext {
  previousQueries: Array<
    [readonly unknown[], PatientAppointmentsResponse | undefined]
  >;
}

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

const STATUS_COLORS: Record<AppointmentStatus, CalendarEvent['color']> = {
  scheduled: 'blue',
  confirmed: 'green',
  in_progress: 'purple',
  completed: 'gray',
  cancelled: 'red',
  no_show: 'orange'
};

export function useTabAppointmentHistory(
  patientId: string,
  fallbackPatientName?: string
) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const transferDialogStore = useTransferAppointmentDialogStore();
  const storedPreferences = useUserPreferencesStore((state) => state.calendar);

  const [view, setView] = useState<CalendarView>(storedPreferences.view);
  const [rangeDays, setRangeDays] = useState<RangeDays>(
    storedPreferences.rangeDays
  );
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());

  const rangeStart = useMemo(() => {
    if (view === 'month') {
      return startOfMonth(selectedDate);
    }

    return getRangeStartDate(selectedDate, rangeDays);
  }, [view, selectedDate, rangeDays]);

  const rangeEnd = useMemo(() => {
    if (view === 'month') {
      return endOfMonth(selectedDate);
    }

    return getRangeEndDate(rangeStart, rangeDays);
  }, [view, selectedDate, rangeDays, rangeStart]);

  const appointmentParams = useMemo(
    () => ({
      startDate: rangeStart.toISOString(),
      endDate: rangeEnd.toISOString(),
      limit: 100,
      page: 1
    }),
    [rangeStart, rangeEnd]
  );

  const appointmentsQuery = patientsApi.useGetPatientAppointments(
    patientId,
    appointmentParams
  );
  const patientDoctorsQuery = patientsApi.useGetPatientDoctors(patientId, {
    placeholderData: (previousData) => previousData
  });

  const updateAppointmentMutation = patientsApi.useUpdatePatientAppointment({
    onMutate: async (variables) => {
      const baseKey = patientsKeys.appointmentLists();
      await queryClient.cancelQueries({ queryKey: baseKey });

      const previousQueries =
        queryClient.getQueriesData<PatientAppointmentsResponse>({
          queryKey: baseKey
        });

      previousQueries.forEach(([queryKey, data]) => {
        if (!data) return;
        queryClient.setQueryData<PatientAppointmentsResponse>(queryKey, {
          ...data,
          data: data.data.map((appointment) => {
            if (appointment.id !== variables.appointmentId) {
              return appointment;
            }

            return {
              ...appointment,
              ...variables.body,
              startTime: variables.body.startTime ?? appointment.startTime,
              endTime: variables.body.endTime ?? appointment.endTime,
              status: variables.body.status ?? appointment.status,
              notes: variables.body.notes ?? appointment.notes,
              updatedAt: new Date().toISOString()
            };
          })
        });
      });

      return { previousQueries } satisfies OptimisticUpdateContext;
    },
    onError: (error, _variables, context) => {
      if (context?.previousQueries) {
        context.previousQueries.forEach(([queryKey, data]) => {
          queryClient.setQueryData(queryKey, data);
        });
      }
      handleApiError(error);
    }
  });

  const handleEventDrop = (
    event: CalendarEvent,
    newStartDate: Date,
    newEndDate: Date
  ) => {
    const appointmentId = String(event.id);
    if (appointmentId.startsWith('temp-')) return;

    updateAppointmentMutation.mutate({
      appointmentId,
      body: {
        startTime: newStartDate.toISOString(),
        endTime: newEndDate.toISOString()
      }
    });
  };

  const handleEventResize = (event: CalendarEvent, newEndDate: Date) => {
    const appointmentId = String(event.id);
    if (appointmentId.startsWith('temp-')) return;

    updateAppointmentMutation.mutate({
      appointmentId,
      body: {
        endTime: newEndDate.toISOString()
      }
    });
  };

  const { doctors, users, events } = useMemo(() => {
    const resolvedFallbackPatientName =
      fallbackPatientName?.trim() ||
      t('patientDetail.appointmentHistory.unknownPatient');
    const fallbackDentist = t(
      'patientDetail.appointmentHistory.unknownDentist'
    );
    const appointments = appointmentsQuery.data?.data ?? [];
    const doctorsData = patientDoctorsQuery.data ?? [];
    const doctorsMap = new Map<string, CalendarDoctor>();
    const userMap = new Map<string, CalendarUser>();

    doctorsData.forEach((doctor, index) => {
      const name = doctor.user?.name?.trim() || fallbackDentist;
      const avatar = doctor.user?.image ?? null;
      doctorsMap.set(doctor.id, {
        id: doctor.id,
        name,
        avatar,
        specialty: doctor.specialization ?? '',
        color: generateDoctorColor(index)
      });
      userMap.set(doctor.id, {
        id: doctor.id,
        name,
        picturePath: avatar
      });
    });

    const fallbackUser: CalendarUser = {
      id: 'unknown',
      name: fallbackDentist,
      picturePath: null
    };

    const mappedEvents: CalendarEvent[] = appointments.map((appointment) => {
      const dentistId = appointment.dentist?.id ?? appointment.dentistId;
      const user = userMap.get(dentistId) ?? fallbackUser;
      const patientFullName = `${appointment.patient?.firstName ?? ''} ${
        appointment.patient?.lastName ?? ''
      }`.trim();
      const patientName = patientFullName || resolvedFallbackPatientName;

      return {
        id: appointment.id,
        patientName,
        description: appointment.dentist?.user?.name ?? '',
        startDate: appointment.startTime,
        endDate: appointment.endTime,
        color: STATUS_COLORS[appointment.status] ?? 'blue',
        user,
        patientId: appointment.patientId,
        dentistId: appointment.dentistId
      };
    });

    return {
      doctors: Array.from(doctorsMap.values()),
      users: Array.from(userMap.values()),
      events: mappedEvents
    };
  }, [
    appointmentsQuery.data,
    fallbackPatientName,
    patientDoctorsQuery.data,
    t
  ]);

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
      transferDialogStore.open({
        event,
        fromDoctor,
        toDoctor,
        newStartDate,
        newEndDate
      });
    },
    [doctors, transferDialogStore]
  );

  const confirmTransfer = useCallback(() => {
    const data = transferDialogStore.transferData;
    if (!data) return;
    transferDialogStore.setIsTransferring(true);
    const appointmentId = String(data.event.id);
    updateAppointmentMutation.mutate(
      {
        appointmentId,
        body: {
          dentistId: data.toDoctor.id,
          startTime: data.newStartDate.toISOString(),
          endTime: data.newEndDate.toISOString()
        }
      },
      {
        onSuccess: () => transferDialogStore.close(),
        onError: () => transferDialogStore.setIsTransferring(false)
      }
    );
  }, [transferDialogStore, updateAppointmentMutation]);

  return {
    events,
    users,
    doctors,
    view,
    rangeDays,
    selectedDate,
    setView,
    setRangeDays,
    setSelectedDate,
    handleEventDrop,
    handleEventResize,
    handleEventDoctorChange,
    confirmTransfer,
    isLoading: appointmentsQuery.isLoading
  };
}
