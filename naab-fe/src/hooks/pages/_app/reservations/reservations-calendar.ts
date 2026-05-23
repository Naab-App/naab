import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import type {
  CalendarDoctor,
  CalendarEvent,
  CalendarUser,
  CalendarView
} from '@/@types/common/big-calendar';
import { hooks as dentistsHooks } from '@/lib/convex/data/dentists';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';
import { hooks as visitsHooks } from '@/lib/convex/data/visits';
import { getErrorMessage } from '@/lib/errors';
import { useNavigate, useRouterState } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { usePermissions } from '@/hooks/common/permissions';
import { useVisitsTreatmentPlansPermissions } from '@/hooks/common/visits-treatment-plans-permissions';
import {
  DEFAULT_VISIBLE_HOURS,
  DEFAULT_WORKING_HOURS,
  RESERVATIONS_DEFAULT_VIEW,
  RESERVATIONS_FILTER_RANGE_DAYS,
  generateDoctorColor,
  getMustIncludeDentistId
} from '@/hooks/pages/_app/reservations/reservations-calendar.constants';
import {
  clearReservationsNotificationHighlight,
  formatCalendarDaySearchParam,
  getActiveReservationsRouteSearch,
  getInitialSelectedDate,
  isReservationsWindowPathname,
  parseCalendarDaySearchParam,
  parseCalendarViewSearchParam,
  readInitialCalendarDateFromSearch,
  readInitialCalendarViewFromSearch,
  readReservationsNotificationHighlight
} from '@/hooks/pages/_app/reservations/reservations-calendar.route';
import {
  transformDentistToCalendarDoctor,
  transformVisitToCalendarEvent
} from '@/hooks/pages/_app/reservations/reservations-calendar.transforms';
import { useReservationsCalendarEventHandlers } from '@/hooks/pages/_app/reservations/use-reservations-calendar-event-handlers';
import { usePendingVisitCreateStore } from '@/stores/pending-visit-create';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { filterEventsByView } from '@/utils/common/big-calendar';
import { getSystemTimeZone } from '@/utils/common/time-zone';
import { getTrimmedName } from '@/utils/common/trimmed-string';
import {
  type ReservationsCalendarView,
  getVisitQueryWindow
} from '@/utils/pages/_app/reservations/visit-query-window';

export function useReservationsCalendar() {
  const { t } = useTranslation();
  const initialIsReservationsRouteActiveRef = useRef(
    isReservationsWindowPathname()
  );
  const initialCalendarDateRef = useRef(readInitialCalendarDateFromSearch());
  const initialCalendarViewRef = useRef(readInitialCalendarViewFromSearch());
  const initialRouteDateParamRef = useRef(
    initialCalendarDateRef.current
      ? formatCalendarDaySearchParam(initialCalendarDateRef.current)
      : null
  );
  const initialHighlightTargetRef = useRef(
    initialIsReservationsRouteActiveRef.current
      ? readReservationsNotificationHighlight()
      : null
  );
  const activeRouteSearch = useRouterState({
    select: (state) =>
      getActiveReservationsRouteSearch(
        state.location.pathname,
        state.location.search
      )
  });
  const isReservationsRouteActive = activeRouteSearch !== null;
  const [cachedDentistId, setCachedDentistId] = useState(
    activeRouteSearch?.dentistId
  );
  const storedCalendar = useUserPreferencesStore((state) => state.calendar);
  const [systemTimeZone, setSystemTimeZone] = useState(getSystemTimeZone);
  const clearPendingVisitCreateSelection = usePendingVisitCreateStore(
    (state) => state.clearSelection
  );
  const setPendingVisitCreateSelection = usePendingVisitCreateStore(
    (state) => state.setSelection
  );
  const [selectedDate, setSelectedDate] = useState<Date>(() =>
    getInitialSelectedDate(
      initialHighlightTargetRef.current,
      initialCalendarDateRef.current
    )
  );
  const [calendarView, setCalendarView] = useState<ReservationsCalendarView>(
    initialCalendarViewRef.current
  );
  const lastAppliedRouteDateRef = useRef<string | null>(
    initialRouteDateParamRef.current
  );
  const [reservationHighlightTarget, setReservationHighlightTarget] = useState(
    initialCalendarDateRef.current ? null : initialHighlightTargetRef.current
  );
  const [highlightedEventIds, setHighlightedEventIds] = useState<
    Set<CalendarEvent['id']>
  >(() => new Set());
  const highlightTimeoutRef = useRef<number | null>(null);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [currentTimeScrollKey, setCurrentTimeScrollKey] = useState(() =>
    initialIsReservationsRouteActiveRef.current ? 1 : 0
  );
  const selectedDentistId = isReservationsRouteActive
    ? activeRouteSearch?.dentistId
    : cachedDentistId;
  const navigate = useNavigate();
  const updateVisitMutation = visitsHooks.useUpdateVisit({
    onError: (error) => {
      toast.error(getErrorMessage(error));
    }
  });
  const deleteVisitMutation = visitsHooks.useDeleteVisit();
  const { dentistId: currentUserDentistId } = usePermissions();
  const visitsTreatmentPlansPermissions = useVisitsTreatmentPlansPermissions();
  const canCreateVisitForDentist = useCallback(
    (targetDentistId: string) => {
      return visitsTreatmentPlansPermissions.canCreateEditForDentist(
        targetDentistId
      );
    },
    [visitsTreatmentPlansPermissions]
  );

  useEffect(() => {
    if (isReservationsRouteActive) {
      setCachedDentistId(activeRouteSearch?.dentistId);
    }
  }, [activeRouteSearch?.dentistId, isReservationsRouteActive]);

  useLayoutEffect(() => {
    if (!isReservationsRouteActive) {
      return;
    }

    const routeDateParam = activeRouteSearch?.date ?? null;
    if (routeDateParam === lastAppliedRouteDateRef.current) {
      return;
    }

    lastAppliedRouteDateRef.current = routeDateParam;

    const routeDate = parseCalendarDaySearchParam(routeDateParam);
    if (routeDate) {
      setSelectedDate(routeDate);
    }
  }, [activeRouteSearch?.date, isReservationsRouteActive]);

  useLayoutEffect(() => {
    if (!isReservationsRouteActive) {
      return;
    }

    setCalendarView(activeRouteSearch?.view ?? RESERVATIONS_DEFAULT_VIEW);
  }, [activeRouteSearch?.view, isReservationsRouteActive]);

  const wasReservationsRouteActiveForScrollRef = useRef(
    isReservationsRouteActive
  );
  useLayoutEffect(() => {
    const wasReservationsRouteActive =
      wasReservationsRouteActiveForScrollRef.current;
    wasReservationsRouteActiveForScrollRef.current = isReservationsRouteActive;

    if (!isReservationsRouteActive || wasReservationsRouteActive) {
      return;
    }

    setCurrentTimeScrollKey((key) => key + 1);
  }, [isReservationsRouteActive]);

  const wasReservationsRouteActiveRef = useRef(isReservationsRouteActive);
  useEffect(() => {
    const wasReservationsRouteActive = wasReservationsRouteActiveRef.current;
    wasReservationsRouteActiveRef.current = isReservationsRouteActive;

    if (!isReservationsRouteActive || wasReservationsRouteActive) {
      return;
    }

    const highlightTarget = readReservationsNotificationHighlight();
    if (!highlightTarget) {
      return;
    }

    setReservationHighlightTarget(highlightTarget);

    if (highlightTarget.scheduledAt && !activeRouteSearch?.date) {
      setSelectedDate(new Date(highlightTarget.scheduledAt));
      lastAppliedRouteDateRef.current = null;
    }
  }, [activeRouteSearch?.date, isReservationsRouteActive]);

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

  const visitQueryWindow = useMemo(
    () => getVisitQueryWindow(selectedDate, calendarView),
    [calendarView, selectedDate]
  );
  const visitListParams = useMemo(
    () => ({
      start: visitQueryWindow.start.toISOString(),
      end: visitQueryWindow.end.toISOString(),
      sortBy: 'scheduledAt' as const,
      sortOrder: 'asc' as const
    }),
    [visitQueryWindow.end, visitQueryWindow.start]
  );

  const visitsQuery = visitsHooks.useGetVisits(visitListParams, {
    staleWhileRevalidate: true
  });
  const visitsData = visitsQuery.data;

  const mustIncludeDentistId = useMemo(
    () => getMustIncludeDentistId([selectedDentistId, currentUserDentistId]),
    [currentUserDentistId, selectedDentistId]
  );

  const dentistsQuery = dentistsHooks.useGetDentistsSummary(
    {
      page: 1,
      limit: 200,
      mustInclude: mustIncludeDentistId
    },
    { enabled: true }
  );
  const dentistsData = dentistsQuery.data;

  const patientsList = patientsHooks.useGetPatients(
    { page: 1, limit: 500 },
    { enabled: true }
  );
  const patientsCount = patientsList.data?.meta.total;
  const patientNameById = useMemo(() => {
    const map = new Map<string, string>();

    for (const patient of patientsList.data?.data ?? []) {
      const name = getTrimmedName(patient.fullName);
      if (name) {
        map.set(patient.id, name);
      }
    }

    return map;
  }, [patientsList.data?.data]);
  const calendarRenderers = useMemo(
    () =>
      dentistsQuery.isPending
        ? {
            doctorViewEmptyState: {
              title: t('common.loading'),
              description: undefined
            }
          }
        : undefined,
    [dentistsQuery.isPending, t]
  );

  const doctors = useMemo(() => {
    const doctorsMap = new Map<string, CalendarDoctor>();

    (dentistsData?.data ?? [])
      .filter((dentist) => dentist.isArchived !== true)
      .forEach((dentist) => {
        doctorsMap.set(
          dentist.id,
          transformDentistToCalendarDoctor(dentist, doctorsMap.size)
        );
      });

    (visitsData?.data ?? []).forEach((visit) => {
      if (visit.isDentistArchived === true) {
        return;
      }
      if (doctorsMap.has(visit.dentistId)) {
        return;
      }

      doctorsMap.set(visit.dentistId, {
        id: visit.dentistId,
        name: getTrimmedName(visit.dentistName) ?? 'Unknown',
        avatar: null,
        specialty: '',
        color: generateDoctorColor(doctorsMap.size),
        isArchived: false
      });
    });

    const allDoctors = Array.from(doctorsMap.values());
    const scopedDoctors =
      visitsTreatmentPlansPermissions.canViewOwnScope &&
      !visitsTreatmentPlansPermissions.canViewAllScope &&
      currentUserDentistId
        ? allDoctors.filter((d) => d.id === currentUserDentistId)
        : allDoctors;

    if (!selectedDentistId) {
      return scopedDoctors;
    }

    const selectedIndex = scopedDoctors.findIndex(
      (doctor) => doctor.id === selectedDentistId
    );
    if (selectedIndex === -1) {
      return scopedDoctors;
    }

    const selectedDoctor = scopedDoctors[selectedIndex];

    return [
      selectedDoctor,
      ...scopedDoctors.slice(0, selectedIndex),
      ...scopedDoctors.slice(selectedIndex + 1)
    ];
  }, [
    visitsTreatmentPlansPermissions,
    currentUserDentistId,
    selectedDentistId,
    dentistsData,
    visitsData
  ]);

  const resolvedCalendarTimeZone =
    storedCalendar.timeZoneMode === 'manual'
      ? storedCalendar.timeZone
      : systemTimeZone;

  const events = useMemo(() => {
    if (!visitsData) return [];

    const scopeOwnOnly =
      visitsTreatmentPlansPermissions.canViewOwnScope &&
      !visitsTreatmentPlansPermissions.canViewAllScope &&
      currentUserDentistId;

    const visitRows = scopeOwnOnly
      ? visitsData.data.filter((v) => v.dentistId === currentUserDentistId)
      : visitsData.data;

    return visitRows.map((visit) => {
      const isReadOnly =
        !visitsTreatmentPlansPermissions.canMutateVisitForDentist(
          visit.dentistId
        );

      return transformVisitToCalendarEvent(visit, isReadOnly, patientNameById);
    });
  }, [
    visitsTreatmentPlansPermissions,
    currentUserDentistId,
    patientNameById,
    visitsData
  ]);

  useEffect(() => {
    if (!reservationHighlightTarget) {
      return;
    }

    const targetVisitIds = new Set(reservationHighlightTarget.visitIds);
    const matchingEvents = events.filter((event) =>
      event.visitId
        ? targetVisitIds.has(event.visitId)
        : targetVisitIds.has(String(event.id))
    );
    if (matchingEvents.length === 0) {
      if (!visitsQuery.isLoading && !reservationHighlightTarget.scheduledAt) {
        clearReservationsNotificationHighlight();
        setReservationHighlightTarget(null);
      }

      return;
    }

    setSelectedDate(new Date(matchingEvents[0]!.startDate));
    setHighlightedEventIds(new Set(matchingEvents.map((event) => event.id)));
    clearReservationsNotificationHighlight();
    setReservationHighlightTarget(null);

    if (highlightTimeoutRef.current !== null) {
      window.clearTimeout(highlightTimeoutRef.current);
    }
    highlightTimeoutRef.current = window.setTimeout(() => {
      setHighlightedEventIds(new Set());
      highlightTimeoutRef.current = null;
    }, 2200);
  }, [events, reservationHighlightTarget, visitsQuery.isLoading]);

  useEffect(
    () => () => {
      if (highlightTimeoutRef.current !== null) {
        window.clearTimeout(highlightTimeoutRef.current);
      }
    },
    []
  );

  const visitsInSelectedTimelineCount = useMemo(
    () =>
      filterEventsByView(
        events,
        selectedDate,
        'all',
        calendarView,
        0,
        RESERVATIONS_FILTER_RANGE_DAYS,
        resolvedCalendarTimeZone
      ).length,
    [calendarView, events, resolvedCalendarTimeZone, selectedDate]
  );

  const users: CalendarUser[] = useMemo(() => {
    return doctors.map((doctor) => ({
      id: doctor.id,
      name: doctor.name,
      picturePath: doctor.avatar
    }));
  }, [doctors]);

  useEffect(() => {
    const clearMatchedSelection = () => {
      const pendingVisitCreateSelection =
        usePendingVisitCreateStore.getState().selection;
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
    };

    clearMatchedSelection();

    return usePendingVisitCreateStore.subscribe(clearMatchedSelection);
  }, [clearPendingVisitCreateSelection, events]);

  const handleSelectedDateChange = useCallback(
    (date: Date) => {
      const nextDateParam = formatCalendarDaySearchParam(date);

      lastAppliedRouteDateRef.current = nextDateParam;
      setSelectedDate(date);

      if (
        typeof window !== 'undefined' &&
        new URLSearchParams(window.location.search).get('date') ===
          nextDateParam
      ) {
        return;
      }

      void navigate({
        to: '/reservations',
        replace: true,
        search: (previousSearch) => ({
          ...previousSearch,
          date: nextDateParam
        })
      });
    },
    [navigate]
  );

  const handleCalendarViewChange = useCallback(
    (view: CalendarView) => {
      const reservationsView = parseCalendarViewSearchParam(view);
      if (!reservationsView) {
        return;
      }

      setCalendarView(reservationsView);

      void navigate({
        to: '/reservations',
        replace: true,
        search: (previousSearch) => ({
          ...previousSearch,
          view:
            reservationsView === RESERVATIONS_DEFAULT_VIEW
              ? undefined
              : reservationsView
        })
      });
    },
    [navigate]
  );

  const handleFullScreenToggle = useCallback(() => {
    setIsFullScreen((prev) => !prev);
  }, []);

  const eventHandlers = useReservationsCalendarEventHandlers({
    doctors,
    navigate,
    t,
    visitsTreatmentPlansPermissions,
    canCreateVisitForDentist,
    setPendingVisitCreateSelection,
    clearPendingVisitCreateSelection,
    updateVisitMutation,
    deleteVisitMutation
  });

  return {
    isActive: isReservationsRouteActive,
    events,
    highlightedEventIds,
    users,
    doctors,
    calendarView,
    selectedDate,
    isFullScreen,
    visibleHours: DEFAULT_VISIBLE_HOURS,
    workingHours: DEFAULT_WORKING_HOURS,
    currentTimeScrollKey,
    isLoading: visitsQuery.isLoading,
    handleCalendarViewChange,
    handleSelectedDateChange,
    handleFullScreenToggle,
    handleTimeSlotWithDoctorPress: eventHandlers.handleTimeSlotWithDoctorPress,
    handleTimeSlotRangeWithDoctorSelect:
      eventHandlers.handleTimeSlotRangeWithDoctorSelect,
    canCreateInDoctorColumn: canCreateVisitForDentist,
    handleEventPress: eventHandlers.handleEventPress,
    handlePatientArrivalChange: eventHandlers.handlePatientArrivalChange,
    handleShowDetails: eventHandlers.handleShowDetails,
    handleViewPatientPress: eventHandlers.handleViewPatientPress,
    handlePayInvoicePress: eventHandlers.handlePayInvoicePress,
    handleEventDrop: eventHandlers.handleEventDrop,
    handleEventResize: eventHandlers.handleEventResize,
    handleEventDoctorChange:
      visitsTreatmentPlansPermissions.canChangeAssignedDentist
        ? eventHandlers.handleEventDoctorChange
        : undefined,
    handleEventsDelete: eventHandlers.handleEventsDelete,
    deleteVisitDialog: {
      isOpen: eventHandlers.deleteDialog.isOpen,
      isConfirming: eventHandlers.deleteDialog.isConfirming,
      events: eventHandlers.deleteDialog.items,
      closeDialog: eventHandlers.deleteDialog.close,
      confirmDelete: eventHandlers.deleteDialog.confirm
    },
    calendarRenderers,
    patientsCount,
    visitsInSelectedTimelineCount
  };
}
