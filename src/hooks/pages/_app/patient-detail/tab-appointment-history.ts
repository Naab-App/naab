import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import type {
  CalendarEvent,
  CalendarUser,
  CalendarView,
  RangeDays
} from '@/@types/common/big-calendar';
import { patients as patientsApi, patientsKeys } from '@/api/patients';
import type { PatientAppointmentsResponse } from '@/api/patients/types';
import { useQueryClient } from '@tanstack/react-query';
import { endOfMonth, startOfMonth } from 'date-fns';

import { useUserPreferencesStore } from '@/stores/user-preferences';
import { getRangeEndDate, getRangeStartDate } from '@/utils/common/big-calendar';
import { handleApiError } from '@/utils/common/handle-api-error';

type AppointmentStatus = PatientAppointmentsResponse['data'][number]['status'];

interface OptimisticUpdateContext {
  previousQueries: Array<
    [readonly unknown[], PatientAppointmentsResponse | undefined]
  >;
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

  const { users, events } = useMemo(() => {
    const resolvedFallbackPatientName =
      fallbackPatientName?.trim() ||
      t('patientDetail.appointmentHistory.unknownPatient');
    const fallbackDentist = t(
      'patientDetail.appointmentHistory.unknownDentist'
    );
    const appointments = appointmentsQuery.data?.data ?? [];
    const userMap = new Map<string, CalendarUser>();

    appointments.forEach((appointment) => {
      const userId = appointment.dentist?.id ?? appointment.dentistId;
      const name = appointment.dentist?.user?.name?.trim() || fallbackDentist;
      const picturePath = appointment.dentist?.user?.image ?? null;

      if (!userMap.has(userId)) {
        userMap.set(userId, { id: userId, name, picturePath });
      }
    });

    const fallbackUser: CalendarUser = {
      id: 'unknown',
      name: fallbackDentist,
      picturePath: null
    };

    const mappedEvents: CalendarEvent[] = appointments.map((appointment) => {
      const userId = appointment.dentist?.id ?? appointment.dentistId;
      const user = userMap.get(userId) ?? fallbackUser;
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
      users: Array.from(userMap.values()),
      events: mappedEvents
    };
  }, [appointmentsQuery.data, fallbackPatientName, t]);

  return {
    events,
    users,
    view,
    rangeDays,
    selectedDate,
    setView,
    setRangeDays,
    setSelectedDate,
    handleEventDrop,
    handleEventResize,
    isLoading: appointmentsQuery.isLoading
  };
}
