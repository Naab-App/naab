import { useCallback, useMemo, useState } from 'react';

import type {
  CalendarDoctor,
  CalendarEvent,
  CalendarUser,
  CalendarView,
  RangeDays
} from '@/@types/common/big-calendar';
import { api } from '@/api';
import { useNavigate } from '@tanstack/react-router';
import {
  addMinutes,
  endOfMonth,
  isAfter,
  isBefore,
  startOfMonth
} from 'date-fns';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common';
import { useSession } from '@/hooks/common/use-session';
import { type TransferVisitData, useDialogsStore } from '@/stores/dialogs';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import {
  getRangeEndDate,
  getRangeStartDate
} from '@/utils/common/big-calendar';
import { handleApiError } from '@/utils/common/handle-api-error';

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

const DEFAULT_VISIT_DURATION_MINUTES = 30;

function generateDoctorColor(index: number): string {
  return DOCTOR_COLORS[index % DOCTOR_COLORS.length];
}

function mapVisitStatusToColor(status: string): CalendarEvent['color'] {
  const statusColorMap: Record<string, CalendarEvent['color']> = {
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

function isEventInRange(eventDate: Date, rangeStart: Date, rangeEnd: Date) {
  return !isBefore(eventDate, rangeStart) && !isAfter(eventDate, rangeEnd);
}

export function useTabVisitHistory(patientId: string, fallbackPatientName?: string) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const openDialog = useDialogsStore((state) => state.open);
  const closeDialog = useDialogsStore((state) => state.close);
  const transferData = useDialogsStore((state) =>
    state.getData('transferVisit')
  );
  const setExtras = useDialogsStore((state) => state.setExtras);
  const storedPreferences = useUserPreferencesStore((state) => state.calendar);
  const { hasPermission } = usePermissions();

  const canCreateVisit = hasPermission(PERMISSIONS.VISITS_CREATE);
  const canEditVisit = hasPermission(PERMISSIONS.VISITS_UPDATE);
  const canReadDentists = hasPermission(PERMISSIONS.DENTISTS_READ);

  const sessionQuery = useSession();
  const currentUserId = sessionQuery.data?.user?.id;

  const dentistsSummaryQuery = api.dentists.hooks.useGetDentistsSummary(
    { page: 1, limit: 100 },
    { enabled: canReadDentists }
  );
  const branchesQuery = api.branches.hooks.useGetBranches(
    { limit: 100, isActive: true }
  );
  const patientDentistsQuery = api.patients.hooks.useGetPatientDentists(patientId, {
    placeholderData: (previousData) => previousData
  });
  const visitsQuery = api.visits.hooks.useGetVisits({ patientId });

  const dentistOptions = useMemo(
    () => dentistsSummaryQuery.data?.data ?? [],
    [dentistsSummaryQuery.data?.data]
  );
  const branchOptions = useMemo(
    () => branchesQuery.data?.data ?? [],
    [branchesQuery.data?.data]
  );

  const defaultDentistId = useMemo(() => {
    if (!currentUserId) return dentistOptions[0]?.id ?? null;
    return (
      dentistOptions.find((dentist) => dentist.userId === currentUserId)?.id ??
      dentistOptions[0]?.id ??
      null
    );
  }, [currentUserId, dentistOptions]);

  const defaultBranchId = useMemo(() => {
    if (!branchOptions.length) return null;
    const mainBranch = branchOptions.find((branch) => branch.isMain);
    return mainBranch?.id ?? branchOptions[0]?.id ?? null;
  }, [branchOptions]);

  const createVisitMutation = api.visits.hooks.useCreateVisit({
    onSuccess: () => {
      toast.success(
        t('patientDetail.visitHistory.visitCreated', 'Visit created successfully')
      );
    },
    onError: (error) => {
      handleApiError(error);
    }
  });

  const updateVisitMutation = api.visits.hooks.useUpdateVisit({
    onError: (error) => {
      handleApiError(error);
    }
  });

  const [view, setView] = useState<CalendarView>(storedPreferences.view);
  const [rangeDays, setRangeDays] = useState<RangeDays>(storedPreferences.rangeDays);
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

  const { doctors, users, events } = useMemo(() => {
    const resolvedFallbackPatientName =
      fallbackPatientName?.trim() ||
      t('patientDetail.visitHistory.unknownPatient', 'Patient');
    const fallbackDentist = t('patientDetail.visitHistory.unknownDentist', 'Dentist');
    const doctorsData = patientDentistsQuery.data ?? [];
    const allDentists = dentistOptions;

    const doctorsMap = new Map<string, CalendarDoctor>();
    const usersMap = new Map<string, CalendarUser>();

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
      usersMap.set(doctor.id, {
        id: doctor.id,
        name,
        picturePath: avatar
      });
    });

    const visits = visitsQuery.data?.data ?? [];

    visits.forEach((visit) => {
      if (doctorsMap.has(visit.dentistId)) return;
      const summaryDentist = allDentists.find((dentist) => dentist.id === visit.dentistId);
      const name =
        summaryDentist?.user?.name?.trim() ||
        visit.dentistName ||
        fallbackDentist;
      const avatar = summaryDentist?.user?.image ?? null;

      doctorsMap.set(visit.dentistId, {
        id: visit.dentistId,
        name,
        avatar,
        specialty: summaryDentist?.specialization ?? '',
        color: summaryDentist?.color ?? generateDoctorColor(doctorsMap.size)
      });
      usersMap.set(visit.dentistId, {
        id: visit.dentistId,
        name,
        picturePath: avatar
      });
    });

    const fallbackUser: CalendarUser = {
      id: 'unknown',
      name: fallbackDentist,
      picturePath: null
    };

    const visitEvents: CalendarEvent[] = visits
      .filter((visit) => !!visit.scheduledAt)
      .filter((visit) =>
        isEventInRange(new Date(visit.scheduledAt as string), rangeStart, rangeEnd)
      )
      .map((visit) => {
        const user = usersMap.get(visit.dentistId) ?? fallbackUser;
        const startDate = visit.scheduledAt as string;
        const endDate =
          visit.endTime ??
          addMinutes(new Date(startDate), DEFAULT_VISIT_DURATION_MINUTES).toISOString();

        return {
          id: visit.id,
          title: visit.title ?? null,
          patientName: resolvedFallbackPatientName,
          description: visit.notes ?? '',
          startDate,
          endDate,
          color: mapVisitStatusToColor(visit.status),
          user,
          patientId: visit.patientId,
          dentistId: visit.dentistId,
          visitId: visit.id,
          isReadOnly: false,
          readOnlyReasons: []
        };
      });

    return {
      doctors: Array.from(doctorsMap.values()),
      users: Array.from(usersMap.values()),
      events: visitEvents
    };
  }, [
    fallbackPatientName,
    patientDentistsQuery.data,
    visitsQuery.data,
    dentistOptions,
    rangeStart,
    rangeEnd,
    t
  ]);

  const handleEventDrop = useCallback(
    (event: CalendarEvent, newStartDate: Date, newEndDate: Date) => {
      if (event.isReadOnly) return;
      if (!event.visitId || !event.patientId) return;

      updateVisitMutation.mutate({
        visitId: event.visitId,
        body: {
          scheduledAt: newStartDate.toISOString(),
          endTime: newEndDate.toISOString()
        },
        patientId: event.patientId
      });
    },
    [updateVisitMutation]
  );

  const handleEventResize = useCallback(
    (event: CalendarEvent, newEndDate: Date) => {
      if (event.isReadOnly) return;
      if (!event.visitId || !event.patientId) return;

      updateVisitMutation.mutate({
        visitId: event.visitId,
        body: {
          endTime: newEndDate.toISOString()
        },
        patientId: event.patientId
      });
    },
    [updateVisitMutation]
  );

  const handleEventDoctorChange = useCallback(
    (
      event: CalendarEvent,
      newDoctorId: string,
      newStartDate: Date,
      newEndDate: Date
    ) => {
      if (event.isReadOnly) return;
      if (!event.visitId || !event.patientId) return;

      const fromDoctor = doctors.find((doctor) => doctor.id === event.dentistId);
      const toDoctor = doctors.find((doctor) => doctor.id === newDoctorId);
      if (!fromDoctor || !toDoctor) return;

      openDialog('transferVisit', {
        event,
        fromDoctor,
        toDoctor,
        newStartDate,
        newEndDate
      } as TransferVisitData);
    },
    [doctors, openDialog]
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
        endTime: addMinutes(
          scheduledDate,
          DEFAULT_VISIT_DURATION_MINUTES
        ).toISOString()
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
      if (!event.visitId || !event.patientId) return;

      const isLate = event.color === 'orange';
      updateVisitMutation.mutate({
        visitId: event.visitId,
        body: {
          status: isLate ? 'scheduled' : 'late'
        },
        patientId: event.patientId
      });
    },
    [updateVisitMutation]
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

  const handleViewPatientPress = useCallback(() => {
    navigate({
      to: '/patients/$patientId',
      params: { patientId },
      search: { tab: 'patient-information' }
    });
  }, [navigate, patientId]);

  const confirmTransfer = useCallback(() => {
    const data = transferData;
    if (!data) return;
    if (data.event.isReadOnly) return;
    if (!data.event.visitId || !data.event.patientId) return;

    setExtras('transferVisit', { isTransferring: true });

    updateVisitMutation.mutate(
      {
        visitId: data.event.visitId,
        body: {
          dentistId: data.toDoctor.id,
          scheduledAt: data.newStartDate.toISOString(),
          endTime: data.newEndDate.toISOString()
        },
        patientId: data.event.patientId
      },
      {
        onSuccess: () => closeDialog('transferVisit'),
        onError: () =>
          setExtras('transferVisit', { isTransferring: false })
      }
    );
  }, [transferData, setExtras, closeDialog, updateVisitMutation]);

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
    handleEventDrop: canEditVisit ? handleEventDrop : undefined,
    handleEventResize: canEditVisit ? handleEventResize : undefined,
    handleEventDoctorChange: canEditVisit ? handleEventDoctorChange : undefined,
    handleTimeSlotPress: canCreateVisit ? handleTimeSlotPress : undefined,
    handleTimeSlotWithDoctorPress: canCreateVisit
      ? handleTimeSlotWithDoctorPress
      : undefined,
    handleMarkLate: canEditVisit ? handleMarkLate : undefined,
    handleShowDetails,
    handleViewPatientPress,
    confirmTransfer,
    isLoading: visitsQuery.isLoading
  };
}
