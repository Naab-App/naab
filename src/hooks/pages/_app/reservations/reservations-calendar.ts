import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  CalendarDoctor,
  CalendarEvent,
  CalendarUser,
  VisibleHours,
  WorkingHours
} from '@/@types/common/big-calendar';
import type { DentistListResponse, VisitListResponse } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useMutation, useQuery } from '@/lib/convex/convex-react-bindings';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';
import { fetchInvoiceDetails } from '@/lib/convex/imperative/fetch-invoice';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { addMinutes, startOfDay } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useDeleteDialogState } from '@/hooks/common/delete-dialog-state';
import { usePermissions } from '@/hooks/common/permissions';
import { openCreateVisitWithValidation } from '@/stores/dialogs/selectors';
import {
  type CreateVisitDialogOpenOptions,
  useDialogsStore
} from '@/stores/dialogs/store';
import { usePendingVisitCreateStore } from '@/stores/pending-visit-create';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { filterEventsByView } from '@/utils/common/big-calendar';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';
import { getSystemTimeZone } from '@/utils/common/time-zone';
import {
  isVisitLate,
  mapVisitCalendarColor
} from '@/utils/common/visit-status';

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

function buildMustIncludeParam(ids: Array<string | null | undefined>): string {
  const uniqueSortedIds = Array.from(
    new Set(ids.filter((id): id is string => Boolean(id)))
  ).sort();

  return uniqueSortedIds.join(',');
}

function generateDoctorColor(index: number): string {
  return DOCTOR_COLORS[index % DOCTOR_COLORS.length];
}

type ApiDentist = DentistListResponse['data'][number];
type ApiVisit = VisitListResponse['data'][number];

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

function transformVisitToCalendarEvent(
  visit: ApiVisit,
  isReadOnly = false
): CalendarEvent {
  const patientName = visit.title ?? 'Unknown Patient';
  const hasPatientArrived = Boolean(visit.patientArrivedAt);
  const late = !hasPatientArrived && isVisitLate(visit.lateByMinutes);
  const startDate = visit.scheduledAt ?? new Date().toISOString();
  const endDate =
    visit.endTime ??
    addMinutes(
      new Date(startDate),
      DEFAULT_VISIT_DURATION_MINUTES
    ).toISOString();

  return {
    id: visit.id,
    title: visit.title ?? null,
    startDate,
    endDate,
    patientName,
    color: mapVisitCalendarColor(
      visit.status,
      visit.lateByMinutes ?? null,
      visit.patientArrivedAt ?? null
    ),
    description: visit.notes ?? '',
    dentistId: visit.dentistId,
    patientId: visit.patientId,
    visitId: visit.id,
    user: {
      id: visit.dentistId,
      name: visit.dentistName ?? '',
      picturePath: null
    },
    invoiceId: visit.invoiceId ?? null,
    invoiceStatus: visit.invoiceStatus ?? null,
    isReadOnly,
    readOnlyReasons: [],
    isLate: late,
    lateByMinutes: visit.lateByMinutes ?? null,
    patientArrivedAt: visit.patientArrivedAt ?? null,
    status: visit.status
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

export function useReservationsCalendar() {
  const { t } = useTranslation();
  const storedCalendar = useUserPreferencesStore((state) => state.calendar);
  const [systemTimeZone, setSystemTimeZone] = useState(getSystemTimeZone);
  const authedQuerySkip = useConvexAuthedQuerySkip();
  const activeClinic = useQuery(
    convexApi.clinics.getActive,
    authedQuerySkip ? 'skip' : {}
  );
  const clearPendingVisitCreateSelection = usePendingVisitCreateStore(
    (state) => state.clearSelection
  );
  const pendingVisitCreateSelection = usePendingVisitCreateStore(
    (state) => state.selection
  );
  const setPendingVisitCreateSelection = usePendingVisitCreateStore(
    (state) => state.setSelection
  );
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [isFullScreen, setIsFullScreen] = useState(false);
  const { dentistId: selectedDentistId } = useSearch({
    from: '/_app/reservations'
  });
  const navigate = useNavigate();
  const updateVisitMutation = useMutation(convexApi.visits.update);
  const deleteVisitMutation = useMutation(convexApi.visits.remove);
  const { role, dentistId: currentUserDentistId } = usePermissions();
  const isDentistRole = role.toLowerCase() === 'dentist';

  const canInteractWithDentist = useCallback(
    (targetDentistId?: string | null) => {
      if (!isDentistRole) {
        return true;
      }
      if (!currentUserDentistId || !targetDentistId) {
        return false;
      }

      return targetDentistId === currentUserDentistId;
    },
    [currentUserDentistId, isDentistRole]
  );

  const canCreateVisitForDentist = useCallback(
    (targetDentistId: string) => {
      return canInteractWithDentist(targetDentistId);
    },
    [canInteractWithDentist]
  );

  const baseDate = startOfDay(selectedDate);
  const start = new Date(baseDate);
  start.setDate(start.getDate() - 7);
  const end = new Date(baseDate);
  end.setDate(end.getDate() + 30);

  useEffect(() => {
    const syncSystemTimeZone = () => {
      const nextTimeZone = getSystemTimeZone();
      setSystemTimeZone((currentTimeZone) =>
        currentTimeZone === nextTimeZone ? currentTimeZone : nextTimeZone
      );
    };

    syncSystemTimeZone();

    window.addEventListener('focus', syncSystemTimeZone);
    document.addEventListener('visibilitychange', syncSystemTimeZone);

    const intervalId = window.setInterval(syncSystemTimeZone, 60_000);

    return () => {
      window.removeEventListener('focus', syncSystemTimeZone);
      document.removeEventListener('visibilitychange', syncSystemTimeZone);
      window.clearInterval(intervalId);
    };
  }, []);

  const visitsArgs = useMemo(() => {
    if (authedQuerySkip || !activeClinic?.id) {
      return 'skip' as const;
    }

    return {
      clinicId: activeClinic.id,
      start: start.toISOString(),
      end: end.toISOString()
    };
  }, [activeClinic?.id, authedQuerySkip, end, start]);

  const visitsData = useQuery(convexApi.visits.listDetailed, visitsArgs);

  const mustIncludeDentistIds = useMemo(() => {
    return buildMustIncludeParam([
      ...(visitsData?.data.map((visit) => visit.dentistId) ?? []),
      selectedDentistId,
      currentUserDentistId
    ]);
  }, [currentUserDentistId, selectedDentistId, visitsData]);

  const dentistsArgs = useMemo(() => {
    if (authedQuerySkip || !activeClinic?.id) {
      return 'skip' as const;
    }

    return {
      page: 1,
      limit: 200,
      mustInclude: mustIncludeDentistIds || undefined
    };
  }, [activeClinic?.id, authedQuerySkip, mustIncludeDentistIds]);

  const dentistsData = useQuery(convexApi.dentists.list, dentistsArgs);

  const patientsSummary = patientsHooks.useGetPatientsSummary(
    { page: 1, limit: 500 },
    { enabled: !authedQuerySkip && !!activeClinic?.id }
  );
  const patientsCount = patientsSummary.data?.data.length ?? 0;

  const doctors = useMemo(() => {
    const doctorsMap = new Map<string, CalendarDoctor>();

    (dentistsData?.data ?? []).forEach((dentist, index) => {
      doctorsMap.set(
        dentist.id,
        transformDentistToCalendarDoctor(dentist, index)
      );
    });

    (visitsData?.data ?? []).forEach((visit) => {
      if (doctorsMap.has(visit.dentistId)) {
        return;
      }

      doctorsMap.set(visit.dentistId, {
        id: visit.dentistId,
        name: visit.dentistName?.trim() || 'Unknown',
        avatar: null,
        specialty: '',
        color: generateDoctorColor(doctorsMap.size)
      });
    });

    const allDoctors = Array.from(doctorsMap.values());
    if (!selectedDentistId) {
      return allDoctors;
    }

    const selectedIndex = allDoctors.findIndex(
      (doctor) => doctor.id === selectedDentistId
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
  }, [selectedDentistId, dentistsData, visitsData]);

  const resolvedCalendarTimeZone =
    storedCalendar.timeZoneMode === 'manual'
      ? storedCalendar.timeZone
      : systemTimeZone;

  const events = useMemo(() => {
    if (!visitsData) return [];

    return visitsData.data.map((visit) => {
      const isReadOnly = !canInteractWithDentist(visit.dentistId);

      return transformVisitToCalendarEvent(visit, isReadOnly);
    });
  }, [canInteractWithDentist, visitsData]);

  const visitsInSelectedTimelineCount = useMemo(
    () =>
      filterEventsByView(
        events,
        selectedDate,
        'all',
        'doctor',
        0,
        storedCalendar.rangeDays,
        resolvedCalendarTimeZone
      ).length,
    [events, resolvedCalendarTimeZone, selectedDate, storedCalendar.rangeDays]
  );

  const users: CalendarUser[] = useMemo(() => {
    return doctors.map((doctor) => ({
      id: doctor.id,
      name: doctor.name,
      picturePath: doctor.avatar
    }));
  }, [doctors]);

  useEffect(() => {
    if (!pendingVisitCreateSelection) {
      return;
    }

    const hasMatchingEvent = events.some((event) => {
      if (
        pendingVisitCreateSelection.dentistId &&
        event.dentistId !== pendingVisitCreateSelection.dentistId
      ) {
        return false;
      }

      return (
        event.startDate === pendingVisitCreateSelection.startDate &&
        event.endDate === pendingVisitCreateSelection.endDate
      );
    });

    if (hasMatchingEvent) {
      clearPendingVisitCreateSelection();
    }
  }, [clearPendingVisitCreateSelection, events, pendingVisitCreateSelection]);

  const handleSelectedDateChange = useCallback((date: Date) => {
    setSelectedDate(date);
  }, []);

  const handleFullScreenToggle = useCallback(() => {
    setIsFullScreen((prev) => !prev);
  }, []);

  const getEventRouteTarget = useCallback((event: CalendarEvent) => {
    if (!event.patientId || !event.visitId) {
      return null;
    }

    return {
      patientId: event.patientId,
      visitId: event.visitId
    };
  }, []);

  const getPatientRouteTarget = useCallback((event: CalendarEvent) => {
    if (!event.patientId) {
      return null;
    }

    return { patientId: event.patientId };
  }, []);

  const getMutableVisitId = useCallback(
    (
      event: CalendarEvent,
      targetDentistIds: Array<string | null | undefined> = []
    ) => {
      if (event.isReadOnly) {
        return null;
      }
      if (!canInteractWithDentist(event.dentistId)) {
        return null;
      }
      if (
        targetDentistIds.some(
          (targetDentistId) =>
            !targetDentistId || !canInteractWithDentist(targetDentistId)
        )
      ) {
        return null;
      }
      if (!event.visitId || !event.patientId) {
        return null;
      }

      return String(event.visitId);
    },
    [canInteractWithDentist]
  );

  const updateVisit = useCallback(
    (
      event: CalendarEvent,
      update: Record<string, number | string | null>,
      options?: { targetDentistIds?: Array<string | null | undefined> }
    ) => {
      const visitId = getMutableVisitId(event, options?.targetDentistIds);
      if (!visitId) {
        return;
      }

      void updateVisitMutation({ visitId, ...update }).catch((error) => {
        toast.error(getApiErrorMessage(error));
      });
    },
    [getMutableVisitId, updateVisitMutation]
  );

  const navigateToEventVisit = useCallback(
    (event: CalendarEvent) => {
      const target = getEventRouteTarget(event);
      if (!target) {
        return;
      }

      navigate({
        to: '/patients/$patientId',
        params: { patientId: target.patientId },
        search: { tab: 'teeth-diagram', visitId: target.visitId }
      });
    },
    [getEventRouteTarget, navigate]
  );

  const handleTimeSlotWithDoctorPress = useCallback(
    (date: Date, _hour: number, _minute: number, doctorId: string) => {
      const canCreateForSelectedDoctor = canCreateVisitForDentist(doctorId);
      if (!canCreateForSelectedDoctor) {
        return;
      }
      const requestedStart = new Date(date);
      void openCreateVisitWithValidation(
        t,
        {
          date: requestedStart,
          hour: requestedStart.getHours(),
          minute: requestedStart.getMinutes(),
          dentistId: doctorId
        } as CreateVisitDialogOpenOptions,
        { canCreateVisit: canCreateForSelectedDoctor }
      );
    },
    [canCreateVisitForDentist, t]
  );

  const handleTimeSlotRangeWithDoctorSelect = useCallback(
    async (startDate: Date, endDate: Date, doctorId: string) => {
      const canCreateForSelectedDoctor = canCreateVisitForDentist(doctorId);
      if (!canCreateForSelectedDoctor) {
        return;
      }
      setPendingVisitCreateSelection({
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
        dentistId: doctorId
      });

      const didOpenCreateVisit = await openCreateVisitWithValidation(
        t,
        {
          date: startDate,
          hour: startDate.getHours(),
          minute: startDate.getMinutes(),
          endDate,
          dentistId: doctorId
        } as CreateVisitDialogOpenOptions,
        { canCreateVisit: canCreateForSelectedDoctor }
      );

      if (!didOpenCreateVisit) {
        clearPendingVisitCreateSelection();
      }
    },
    [
      canCreateVisitForDentist,
      clearPendingVisitCreateSelection,
      setPendingVisitCreateSelection,
      t
    ]
  );

  const handleEventPress = useCallback(
    (event: CalendarEvent) => {
      navigateToEventVisit(event);
    },
    [navigateToEventVisit]
  );

  const handleEventDrop = useCallback(
    (event: CalendarEvent, newStartDate: Date, newEndDate: Date) => {
      updateVisit(event, {
        scheduledAt: newStartDate.getTime(),
        endTime: newEndDate.getTime()
      });
    },
    [updateVisit]
  );

  const handleEventResize = useCallback(
    (event: CalendarEvent, newStartDate: Date, newEndDate: Date) => {
      updateVisit(event, {
        scheduledAt: newStartDate.getTime(),
        endTime: newEndDate.getTime()
      });
    },
    [updateVisit]
  );

  const handleEventDoctorChange = useCallback(
    (
      event: CalendarEvent,
      newDoctorId: string,
      newStartDate: Date,
      newEndDate: Date
    ) => {
      const toDoctor = doctors.find((d) => d.id === newDoctorId);
      if (!toDoctor) return;

      updateVisit(
        event,
        {
          dentistId: newDoctorId,
          scheduledAt: newStartDate.getTime(),
          endTime: newEndDate.getTime()
        },
        { targetDentistIds: [newDoctorId] }
      );
    },
    [doctors, updateVisit]
  );

  const executeDeleteVisits = useCallback(
    (events: CalendarEvent[]) => {
      events.forEach((event) => {
        const visitId = getMutableVisitId(event);
        if (!visitId) return;

        void deleteVisitMutation({ visitId }).catch((error) => {
          toast.error(getApiErrorMessage(error));
        });
      });
    },
    [deleteVisitMutation, getMutableVisitId]
  );

  const deleteDialog = useDeleteDialogState(executeDeleteVisits);

  const handleEventsDelete = useCallback(
    (eventsToDelete: CalendarEvent[]) => {
      const deletableEvents = eventsToDelete.filter(
        (event) => getMutableVisitId(event) !== null
      );

      deleteDialog.open(deletableEvents);
    },
    [deleteDialog.open, getMutableVisitId]
  );

  const handlePatientArrivalChange = useCallback(
    (event: CalendarEvent, patientArrived: boolean) => {
      const visitId = getMutableVisitId(event);
      if (!visitId) return;

      void updateVisitMutation({
        visitId,
        patientArrivedAt: patientArrived ? Date.now() : null
      })
        .then(() => {
          toast.success(
            patientArrived
              ? t('reservations.patientArrivalToast.arrived')
              : t('reservations.patientArrivalToast.notArrived')
          );
        })
        .catch((error) => {
          toast.error(getApiErrorMessage(error));
        });
    },
    [getMutableVisitId, updateVisitMutation, t]
  );

  const handleShowDetails = useCallback(
    (event: CalendarEvent) => {
      navigateToEventVisit(event);
    },
    [navigateToEventVisit]
  );

  const handleViewPatientPress = useCallback(
    (event: CalendarEvent) => {
      const target = getPatientRouteTarget(event);
      if (!target) return;

      navigate({
        to: '/patients/$patientId',
        params: { patientId: target.patientId }
      });
    },
    [getPatientRouteTarget, navigate]
  );

  const handlePayInvoicePress = useCallback(async (event: CalendarEvent) => {
    if (!event.invoiceId) return;
    if (event.invoiceStatus === 'paid' || event.invoiceStatus === 'cancelled') {
      return;
    }

    try {
      const invoice = await fetchInvoiceDetails(event.invoiceId);
      const shouldOpenOnSuccessStep = invoice.status === 'paid';
      useDialogsStore.getState().open('payment', {
        invoice: invoice as never,
        defaultStep: shouldOpenOnSuccessStep ? 2 : 0,
        source: 'sales',
        visitDetails: null
      });
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  }, []);

  const visitsInViewLabel =
    visitsInSelectedTimelineCount === 1
      ? t('bigCalendar.visitsInView_one')
      : t('bigCalendar.visitsInView_other', {
          count: visitsInSelectedTimelineCount
        });

  return {
    events,
    users,
    doctors,
    selectedDate,
    isFullScreen,
    visibleHours: DEFAULT_VISIBLE_HOURS,
    workingHours: DEFAULT_WORKING_HOURS,
    isLoading:
      (!authedQuerySkip && activeClinic === undefined) ||
      (visitsArgs !== 'skip' && visitsData === undefined),
    handleSelectedDateChange,
    handleFullScreenToggle,
    handleTimeSlotWithDoctorPress: handleTimeSlotWithDoctorPress,
    handleTimeSlotRangeWithDoctorSelect: handleTimeSlotRangeWithDoctorSelect,
    canCreateInDoctorColumn: canCreateVisitForDentist,
    handleEventPress: handleEventPress,
    handlePatientArrivalChange: handlePatientArrivalChange,
    handleShowDetails: handleShowDetails,
    handleViewPatientPress: handleViewPatientPress,
    handlePayInvoicePress: handlePayInvoicePress,
    handleEventDrop: handleEventDrop,
    handleEventResize: handleEventResize,
    handleEventDoctorChange: !isDentistRole
      ? handleEventDoctorChange
      : undefined,
    handleEventsDelete: handleEventsDelete,
    deleteVisitDialog: {
      isOpen: deleteDialog.isOpen,
      events: deleteDialog.items,
      closeDialog: deleteDialog.close,
      confirmDelete: deleteDialog.confirm
    },
    patientsCount,
    visitsInSelectedTimelineCount,
    countLabel: visitsInViewLabel
  };
}
