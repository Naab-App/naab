import { useCallback, useMemo, useState } from 'react';

import type {
  CalendarDoctor,
  CalendarEvent,
  CalendarUser,
  CalendarView,
  RangeDays
} from '@/@types/common/big-calendar';
import { api } from '@/api';
import type { PatientAppointmentsResponse } from '@/api/patients';
import type { VisitResponse } from '@/api/visits';
import { useNavigate } from '@tanstack/react-router';
import { addMinutes, endOfMonth, startOfMonth } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';
import { useSession } from '@/hooks/common/use-session';
import {
  type TransferAppointmentData,
  useDialogsStore
} from '@/stores/dialogs';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import {
  getRangeEndDate,
  getRangeStartDate
} from '@/utils/common/big-calendar';
import { handleApiError } from '@/utils/common/handle-api-error';

type AppointmentStatus = PatientAppointmentsResponse['data'][number]['status'];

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

const STATUS_COLORS: Record<AppointmentStatus | 'late', CalendarEvent['color']> = {
  scheduled: 'blue',
  confirmed: 'green',
  in_progress: 'purple',
  completed: 'gray',
  cancelled: 'red',
  no_show: 'orange',
  late: 'gray'
};

const DEFAULT_VISIT_DURATION_MINUTES = 30;

const VISIT_STATUS_COLORS: Record<VisitResponse['status'], CalendarEvent['color']> = {
  draft: 'blue',
  scheduled: 'blue',
  in_progress: 'purple',
  completed: 'gray',
  cancelled: 'red'
};

function isVisitEvent(event: CalendarEvent): boolean {
  return !!event.visitId && event.visitId === String(event.id);
}

export function useTabAppointmentHistory(
  patientId: string,
  fallbackPatientName?: string
) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const openDialog = useDialogsStore((state) => state.open);
  const closeDialog = useDialogsStore((state) => state.close);
  const transferData = useDialogsStore((state) =>
    state.getData('transferAppointment')
  );
  const setExtras = useDialogsStore((state) => state.setExtras);
  const storedPreferences = useUserPreferencesStore((state) => state.calendar);
  const { isDentist, dentistId, hasPermission } = usePermissions();
  const canEditAppointment = hasPermission(PERMISSIONS.APPOINTMENTS_UPDATE);

  const sessionQuery = useSession();
  const currentUserId = sessionQuery.data?.user?.id;

  const dentistsSummaryQuery = api.dentists.hooks.useGetDentistsSummary(
    { page: 1, limit: 100 }
  );
  const branchesQuery = api.branches.hooks.useGetBranches(
    { limit: 100, isActive: true }
  );

  const dentistOptions = useMemo(
    () => dentistsSummaryQuery.data?.data ?? [],
    [dentistsSummaryQuery.data?.data]
  );
  const branchOptions = useMemo(
    () => branchesQuery.data?.data ?? [],
    [branchesQuery.data?.data]
  );

  const defaultDentistId = useMemo(() => {
    if (!currentUserId) return null;
    return (
      dentistOptions.find((d) => d.userId === currentUserId)?.id ?? dentistOptions[0]?.id ?? null
    );
  }, [currentUserId, dentistOptions]);

  const defaultBranchId = useMemo(
    () => branchOptions[0]?.id ?? null,
    [branchOptions]
  );

  const createVisitMutation = api.visits.hooks.useCreateVisit({
    onSuccess: () => {
      toast.success(t('patientDetail.appointmentHistory.visitCreated'));
    },
    onError: (error) => {
      handleApiError(error);
    },
  });

  const updateVisitMutation = api.visits.hooks.useUpdateVisit({
    onError: (error) => {
      handleApiError(error);
    },
  });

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

  const appointmentParams = useMemo(() => {
    const params: Record<string, string | number | undefined> = {
      startDate: rangeStart.toISOString(),
      endDate: rangeEnd.toISOString(),
      limit: 100,
      page: 1
    };
    if (isDentist && dentistId) {
      params.dentistId = dentistId;
    }
    return params;
  }, [rangeStart, rangeEnd, isDentist, dentistId]);

  const appointmentsQuery = api.patients.hooks.useGetPatientAppointments(
    patientId,
    appointmentParams
  );
  const patientDentistsQuery = api.patients.hooks.useGetPatientDentists(patientId, {
    placeholderData: (previousData) => previousData
  });

  const visitsQuery = api.visits.hooks.useGetVisits({ patientId });

  const updateAppointmentMutation = api.patients.hooks.useUpdatePatientAppointment({
    onError: (error) => {
      handleApiError(error);
    }
  });

  const handleEventDrop = (
    event: CalendarEvent,
    newStartDate: Date,
    newEndDate: Date
  ) => {
    if (event.isReadOnly) return;

    if (isVisitEvent(event)) {
      updateVisitMutation.mutate({
        visitId: event.visitId!,
        body: { scheduledAt: newStartDate.toISOString() },
        patientId,
      });
      return;
    }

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
    if (event.isReadOnly) return;
    if (isVisitEvent(event)) return;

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
    const doctorsData = patientDentistsQuery.data ?? [];
    const allDentists = dentistOptions;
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
        color: doctor.color ?? generateDoctorColor(index)
      });
      userMap.set(doctor.id, {
        id: doctor.id,
        name,
        picturePath: avatar
      });
    });

    const visits = visitsQuery.data?.data ?? [];
    visits.forEach((v) => {
      if (doctorsMap.has(v.dentistId)) return;
      const summaryDentist = allDentists.find((d) => d.id === v.dentistId);
      const name = summaryDentist?.user?.name?.trim() || v.dentistName || fallbackDentist;
      const avatar = summaryDentist?.user?.image ?? null;
      doctorsMap.set(v.dentistId, {
        id: v.dentistId,
        name,
        avatar,
        specialty: summaryDentist?.specialization ?? '',
        color: summaryDentist?.color ?? generateDoctorColor(doctorsMap.size)
      });
      userMap.set(v.dentistId, {
        id: v.dentistId,
        name,
        picturePath: avatar
      });
    });

    const fallbackUser: CalendarUser = {
      id: 'unknown',
      name: fallbackDentist,
      picturePath: null
    };

    const appointmentEvents: CalendarEvent[] = appointments.map((appointment) => {
      const dentistId = appointment.dentist?.id ?? appointment.dentistId;
      const user = userMap.get(dentistId) ?? fallbackUser;
      const patientFullName = `${appointment.patient?.firstName ?? ''} ${
        appointment.patient?.lastName ?? ''
      }`.trim();
      const patientName = patientFullName || resolvedFallbackPatientName;

      const status = appointment.status as keyof typeof STATUS_COLORS;
      return {
        id: appointment.id,
        title: appointment.title ?? null,
        patientName,
        description: appointment.dentist?.user?.name ?? '',
        startDate: appointment.startTime,
        endDate: appointment.endTime,
        color: STATUS_COLORS[status] ?? 'blue',
        user,
        patientId: appointment.patientId,
        dentistId: appointment.dentistId,
        treatmentPlanId: appointment.treatmentPlanId ?? null,
        visitId: (appointment as { visitId?: string | null }).visitId ?? null,
        isReadOnly: appointment.isReadOnly ?? false,
        readOnlyReasons: appointment.readOnlyReasons ?? []
      };
    });

    const appointmentVisitIds = new Set(
      appointmentEvents.map((e) => e.visitId).filter(Boolean)
    );

    const visitEvents: CalendarEvent[] = visits
      .filter((v) => v.scheduledAt && !appointmentVisitIds.has(v.id))
      .filter((v) => {
        const scheduled = new Date(v.scheduledAt!);
        return scheduled >= rangeStart && scheduled <= rangeEnd;
      })
      .map((v) => {
        const user = userMap.get(v.dentistId) ?? fallbackUser;
        return {
          id: v.id,
          title: v.title ?? null,
          patientName: resolvedFallbackPatientName,
          description: v.dentistName ?? '',
          startDate: v.scheduledAt!,
          endDate: addMinutes(new Date(v.scheduledAt!), DEFAULT_VISIT_DURATION_MINUTES).toISOString(),
          color: VISIT_STATUS_COLORS[v.status] ?? 'blue',
          user,
          patientId: v.patientId,
          dentistId: v.dentistId,
          treatmentPlanId: null,
          visitId: v.id,
          isReadOnly: false,
          readOnlyReasons: []
        };
      });

    return {
      doctors: Array.from(doctorsMap.values()),
      users: Array.from(userMap.values()),
      events: [...appointmentEvents, ...visitEvents]
    };
  }, [
    appointmentsQuery.data,
    fallbackPatientName,
    patientDentistsQuery.data,
    visitsQuery.data,
    dentistOptions,
    rangeStart,
    rangeEnd,
    t
  ]);

  const handleEventDoctorChange = useCallback(
    (
      event: CalendarEvent,
      newDoctorId: string,
      newStartDate: Date,
      newEndDate: Date
    ) => {
      if (event.isReadOnly) return;

      if (isVisitEvent(event)) {
        updateVisitMutation.mutate({
          visitId: event.visitId!,
          body: {
            dentistId: newDoctorId,
            scheduledAt: newStartDate.toISOString(),
          },
          patientId,
        });
        return;
      }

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
    [doctors, openDialog, updateVisitMutation, patientId]
  );

  const createVisitFromSlot = useCallback(
    (date: Date, hour: number, minute: number, doctorId?: string) => {
      const branchId = defaultBranchId;
      const resolvedDentistId = doctorId ?? defaultDentistId;
      if (!branchId || !resolvedDentistId) return;

      const scheduledDate = new Date(date);
      scheduledDate.setHours(hour, minute, 0, 0);

      createVisitMutation.mutate({
        patientId,
        dentistId: resolvedDentistId,
        branchId,
        scheduledAt: scheduledDate.toISOString(),
      });
    },
    [patientId, defaultBranchId, defaultDentistId, createVisitMutation]
  );

  const handleTimeSlotPress = useCallback(
    (date: Date, hour: number, minute: number) => {
      createVisitFromSlot(date, hour, minute);
    },
    [createVisitFromSlot]
  );

  const handleTimeSlotWithDoctorPress = useCallback(
    (date: Date, hour: number, minute: number, doctorId: string) => {
      createVisitFromSlot(date, hour, minute, doctorId);
    },
    [createVisitFromSlot]
  );

  const handleMarkLate = useCallback(
    (event: CalendarEvent) => {
      if (event.isReadOnly) return;

      const isLate = event.color === 'gray';
      updateAppointmentMutation.mutate({
        appointmentId: String(event.id),
        body: {
          status: (isLate ? 'scheduled' : 'late') as 'scheduled' | 'late'
        } as Parameters<typeof updateAppointmentMutation.mutate>[0]['body']
      });
    },
    [updateAppointmentMutation]
  );

  const handleShowDetails = useCallback(
    (event: CalendarEvent) => {
      if (!event.visitId) return;

      navigate({
        to: '/patients/$patientId',
        params: { patientId },
        search: { tab: 'teeth-diagram', visitId: event.visitId }
      });
    },
    [navigate, patientId]
  );

  const handleViewPatientPress = useCallback(
    (event: CalendarEvent) => {
      navigate({
        to: '/patients/$patientId',
        params: { patientId },
        search: { tab: 'patient-information' }
      });
    },
    [navigate, patientId]
  );

  const confirmTransfer = useCallback(() => {
    const data = transferData;
    if (!data) return;
    if (data.event.isReadOnly) return;

    setExtras('transferAppointment', { isTransferring: true });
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
        onSuccess: () => closeDialog('transferAppointment'),
        onError: () =>
          setExtras('transferAppointment', { isTransferring: false })
      }
    );
  }, [transferData, setExtras, closeDialog, updateAppointmentMutation]);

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
    handleTimeSlotPress,
    handleTimeSlotWithDoctorPress,
    handleMarkLate: canEditAppointment ? handleMarkLate : undefined,
    handleShowDetails,
    handleViewPatientPress,
    confirmTransfer,
    isLoading: appointmentsQuery.isLoading
  };
}
